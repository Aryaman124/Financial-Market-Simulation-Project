import pandas as pd
import numpy as np

def run_sma_backtest(price_data, short_window=5, long_window=20, initial_capital=100000.0):
    """
    Runs an SMA crossover backtest on historical price data.
    
    price_data: list of dicts with keys 'date' (YYYY-MM-DD or string) and 'close' (float).
                Expected sorted chronologically.
    short_window: integer (e.g., 5)
    long_window: integer (e.g., 20)
    """
    if len(price_data) < long_window:
        return {
            "success": False,
            "message": f"Insufficient historical data to calculate a {long_window}-day moving average. Need at least {long_window} data points, got {len(price_data)}."
        }
        
    df = pd.DataFrame(price_data)
    df['close'] = pd.to_numeric(df['close'])
    
    # Calculate moving averages
    df['SMA_Short'] = df['close'].rolling(window=short_window, min_periods=1).mean()
    df['SMA_Long'] = df['close'].rolling(window=long_window, min_periods=1).mean()
    
    # Generate signals
    # 1: Short SMA > Long SMA (Bullish / Buy)
    # 0: Short SMA <= Long SMA (Bearish / Sell)
    df['Signal'] = np.where(df['SMA_Short'] > df['SMA_Long'], 1, 0)
    
    # Find crossovers (where Signal changes)
    df['Position'] = df['Signal'].diff()
    
    # Simulate trading strategy
    capital = initial_capital
    shares = 0.0
    trades = []
    portfolio_values = []
    
    # Initial state
    first_price = df.iloc[0]['close']
    buy_and_hold_shares = initial_capital / first_price
    
    for idx, row in df.iterrows():
        price = row['close']
        date = row['date']
        
        # Check for trade execution based on Position (diff of signal)
        # Position = 1 -> Short crossed above Long -> BUY
        # Position = -1 -> Short crossed below Long -> SELL
        if row['Position'] == 1 and capital > 0:
            shares = capital / price
            capital = 0.0
            trades.append({
                "date": date,
                "action": "BUY",
                "price": float(price),
                "shares": float(shares),
                "value": float(shares * price)
            })
        elif row['Position'] == -1 and shares > 0:
            capital = shares * price
            trades.append({
                "date": date,
                "action": "SELL",
                "price": float(price),
                "shares": float(shares),
                "value": float(capital)
            })
            shares = 0.0
            
        # Current portfolio value at the end of this period
        current_val = capital + (shares * price)
        bh_val = buy_and_hold_shares * price
        
        portfolio_values.append({
            "date": date,
            "price": float(price),
            "sma_short": float(row['SMA_Short']) if not pd.isna(row['SMA_Short']) else None,
            "sma_long": float(row['SMA_Long']) if not pd.isna(row['SMA_Long']) else None,
            "strategy_value": float(current_val),
            "bh_value": float(bh_val)
        })
        
    final_value = capital + (shares * df.iloc[-1]['close'])
    strategy_return = ((final_value - initial_capital) / initial_capital) * 100
    bh_return = ((df.iloc[-1]['close'] - first_price) / first_price) * 100
    
    # Format signals for client overlay
    buy_signals = df[df['Position'] == 1][['date', 'close']].to_dict(orient='records')
    sell_signals = df[df['Position'] == -1][['date', 'close']].to_dict(orient='records')
    
    return {
        "success": True,
        "initial_capital": initial_capital,
        "final_value": float(final_value),
        "strategy_return": float(strategy_return),
        "buy_and_hold_return": float(bh_return),
        "trades": trades,
        "history": portfolio_values,
        "buy_signals": buy_signals,
        "sell_signals": sell_signals
    }
