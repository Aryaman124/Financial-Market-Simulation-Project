from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
import os
import random
from datetime import datetime, timedelta

from database import init_db, execute_trade, get_user_portfolio, get_user_balance, get_db_connection
from backtester import run_sma_backtest

app = Flask(__name__)
CORS(app)  # Enable Cross-Origin Resource Sharing for the React frontend

# Initialize database
init_db()

ALPHA_VANTAGE_API_KEY = os.environ.get("ALPHA_VANTAGE_API_KEY", "demo")

def generate_mock_historical_data(symbol, days=100):
    """
    Generates realistic mock historical daily stock prices if Alpha Vantage API is unavailable.
    """
    print(f"Generating mock historical daily data for {symbol}...")
    random.seed(hash(symbol)) # Deterministic per ticker
    
    # Base prices
    base_prices = {
        "AAPL": 175.0,
        "MSFT": 320.0,
        "NVDA": 450.0,
        "JPM": 145.0,
        "V": 235.0,
        "PG": 150.0,
        "AMZN": 130.0,
        "XOM": 110.0,
        "CVX": 160.0
    }
    
    start_price = base_prices.get(symbol.upper(), 100.0)
    current_price = start_price
    
    data = []
    today = datetime.now()
    
    for i in range(days):
        date_str = (today - timedelta(days=days - i)).strftime("%Y-%m-%d")
        # Random walk
        change_pct = random.uniform(-0.02, 0.025) # slightly positive bias
        current_price = max(0.01, current_price * (1 + change_pct))
        data.append({
            "date": date_str,
            "close": round(current_price, 2)
        })
        
    return data

@app.route('/api/portfolio', methods=['GET'])
def get_portfolio():
    user_id = 1  # Hardcoded for demo/user purposes
    try:
        balance = get_user_balance(user_id)
        holdings = get_user_portfolio(user_id)
        return jsonify({
            "success": True,
            "balance": balance,
            "holdings": holdings
        })
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500

@app.route('/api/trade', methods=['POST'])
def trade():
    data = request.json
    if not data:
        return jsonify({"success": False, "message": "No input data provided."}), 400
        
    user_id = 1
    symbol = data.get('symbol')
    action = data.get('action') # 'BUY' or 'SELL'
    shares = data.get('shares')
    price = data.get('price')
    
    if not all([symbol, action, shares, price]):
        return jsonify({"success": False, "message": "Missing required trade parameters."}), 400
        
    try:
        shares = float(shares)
        price = float(price)
    except ValueError:
        return jsonify({"success": False, "message": "Shares and price must be numbers."}), 400
        
    success, message = execute_trade(user_id, symbol, action, shares, price)
    if success:
        return jsonify({"success": True, "message": message, "balance": get_user_balance(user_id)})
    else:
        return jsonify({"success": False, "message": message}), 400

@app.route('/api/trades', methods=['GET'])
def get_trades():
    user_id = 1
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM trades WHERE user_id = ? ORDER BY timestamp DESC", (user_id,))
    rows = cursor.fetchall()
    trades = [dict(row) for row in rows]
    conn.close()
    return jsonify({"success": True, "trades": trades})

@app.route('/api/backtest', methods=['POST'])
def backtest():
    data = request.json or {}
    symbol = data.get('symbol', 'AAPL').upper()
    short_window = int(data.get('short_window', 5))
    long_window = int(data.get('long_window', 20))
    user_key = data.get('apikey')
    
    apikey = user_key if user_key else ALPHA_VANTAGE_API_KEY
    
    # Try fetching from Alpha Vantage
    historical_prices = []
    try:
        url = f"https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol={symbol}&apikey={apikey}"
        print(f"Fetching from Alpha Vantage: {url.replace(apikey, '***')}")
        res = requests.get(url, timeout=10)
        res_json = res.json()
        
        if "Time Series (Daily)" in res_json:
            time_series = res_json["Time Series (Daily)"]
            # Parse daily prices
            for date_str, daily_data in time_series.items():
                historical_prices.append({
                    "date": date_str,
                    "close": float(daily_data["4. close"])
                })
            # Sort chronologically (ascending date)
            historical_prices.sort(key=lambda x: x["date"])
        else:
            # Handle rate limit or key error from Alpha Vantage
            err_msg = res_json.get("Note", res_json.get("Error Message", "Unknown error from API"))
            print(f"Alpha Vantage fetch warning: {err_msg}")
    except Exception as e:
        print(f"Alpha Vantage fetch error: {str(e)}")
        
    # Fallback to mock data if API fails or rate-limited
    if not historical_prices:
        historical_prices = generate_mock_historical_data(symbol, days=100)
        
    # Run backtest
    result = run_sma_backtest(historical_prices, short_window, long_window)
    return jsonify(result)

if __name__ == '__main__':
    # Run backend server on port 5000
    app.run(host='0.0.0.0', port=5000, debug=True)
