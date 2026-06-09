import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), 'database.db')

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Enable foreign keys
    cursor.execute("PRAGMA foreign_keys = ON;")
    
    # Create Users Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        balance REAL NOT NULL DEFAULT 100000.0
    );
    """)
    
    # Create Portfolios Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS portfolios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        symbol TEXT NOT NULL,
        shares REAL NOT NULL DEFAULT 0.0,
        average_cost REAL NOT NULL DEFAULT 0.0,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE(user_id, symbol)
    );
    """)
    
    # Create Trades Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS trades (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        symbol TEXT NOT NULL,
        action TEXT NOT NULL, -- 'BUY' or 'SELL'
        shares REAL NOT NULL,
        price REAL NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    """)
    
    # Insert a default demo user if not exists
    cursor.execute("INSERT OR IGNORE INTO users (username, balance) VALUES ('demo', 100000.0);")
    
    conn.commit()
    conn.close()
    print("Database initialized successfully at:", DB_PATH)

def get_user_portfolio(user_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM portfolios WHERE user_id = ? AND shares > 0", (user_id,))
    rows = cursor.fetchall()
    portfolio = [dict(row) for row in rows]
    conn.close()
    return portfolio

def get_user_balance(user_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT balance FROM users WHERE id = ?", (user_id,))
    row = cursor.fetchone()
    conn.close()
    return row['balance'] if row else 0.0

def execute_trade(user_id, symbol, action, shares, price):
    """
    Executes a trade inside an atomic transaction.
    Returns (success, message)
    """
    if shares <= 0:
        return False, "Shares must be greater than zero."
        
    conn = get_db_connection()
    cursor = conn.cursor()
    
    try:
        # Get current balance
        cursor.execute("SELECT balance FROM users WHERE id = ?", (user_id,))
        user = cursor.fetchone()
        if not user:
            return False, "User not found."
            
        current_balance = user['balance']
        symbol = symbol.upper()
        total_cost = shares * price
        
        if action == 'BUY':
            if current_balance < total_cost:
                return False, f"Insufficient funds. Required: ${total_cost:,.2f}, Available: ${current_balance:,.2f}"
                
            # Deduct balance
            cursor.execute("UPDATE users SET balance = balance - ? WHERE id = ?", (total_cost, user_id))
            
            # Update portfolio holdings
            cursor.execute("SELECT * FROM portfolios WHERE user_id = ? AND symbol = ?", (user_id, symbol))
            holding = cursor.fetchone()
            
            if holding:
                old_shares = holding['shares']
                old_cost = holding['average_cost']
                new_shares = old_shares + shares
                # Calculate new average cost basis
                new_cost = ((old_shares * old_cost) + total_cost) / new_shares
                
                cursor.execute("""
                    UPDATE portfolios 
                    SET shares = ?, average_cost = ? 
                    WHERE user_id = ? AND symbol = ?
                """, (new_shares, new_cost, user_id, symbol))
            else:
                cursor.execute("""
                    INSERT INTO portfolios (user_id, symbol, shares, average_cost)
                    VALUES (?, ?, ?, ?)
                """, (user_id, symbol, shares, price))
                
        elif action == 'SELL':
            # Check existing holdings
            cursor.execute("SELECT shares FROM portfolios WHERE user_id = ? AND symbol = ?", (user_id, symbol))
            holding = cursor.fetchone()
            
            if not holding or holding['shares'] < shares:
                available = holding['shares'] if holding else 0.0
                return False, f"Insufficient shares to sell. Required: {shares}, Available: {available}"
                
            new_shares = holding['shares'] - shares
            total_credit = shares * price
            
            # Add balance
            cursor.execute("UPDATE users SET balance = balance + ? WHERE id = ?", (total_credit, user_id))
            
            if new_shares == 0:
                cursor.execute("DELETE FROM portfolios WHERE user_id = ? AND symbol = ?", (user_id, symbol))
            else:
                cursor.execute("UPDATE portfolios SET shares = ? WHERE user_id = ? AND symbol = ?", (new_shares, user_id, symbol))
        else:
            return False, "Invalid action. Must be 'BUY' or 'SELL'."
            
        # Log trade in history
        cursor.execute("""
            INSERT INTO trades (user_id, symbol, action, shares, price)
            VALUES (?, ?, ?, ?, ?)
        """, (user_id, symbol, action, shares, price))
        
        conn.commit()
        return True, "Trade executed successfully."
        
    except Exception as e:
        conn.rollback()
        return False, f"Database transaction failed: {str(e)}"
    finally:
        conn.close()

if __name__ == '__main__':
    # Initialize the DB if run directly
    init_db()
