import os
import sqlite3

DATABASE_NAME = os.path.join(os.path.dirname(__file__), 'database.db')

def get_db_connection():
    """
    Establishes a connection to the SQLite database.
    Configures row factory to return rows as dictionary-like objects.
    """
    conn = sqlite3.connect(DATABASE_NAME)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """
    Initializes the database by creating the coffees table if it doesn't exist,
    and populates it with sample data if it's empty.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        # Drop old profiles table if it exists to clean up
        cursor.execute("DROP TABLE IF EXISTS profiles;")
        
        # Create coffees table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS coffees (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT,
            image TEXT,
            votes INTEGER DEFAULT 0
        );
        """)
        
        # Check if table is empty
        cursor.execute("SELECT COUNT(*) FROM coffees")
        count = cursor.fetchone()[0]
        
        if count == 0:
            sample_coffees = [
                ('Espresso', 'Strong and concentrated coffee', 'espresso.png', 0),
                ('Latte', 'Smooth coffee with milk', 'latte.png', 0),
                ('Cappuccino', 'Foamy milk coffee', 'cappuccino.png', 0),
                ('Americano', 'Espresso diluted with water', 'americano.png', 0),
                ('Mocha', 'Chocolate flavored coffee', 'mocha.png', 0),
                ('Cold Brew', 'Smooth, cold-steeped coffee', 'cold_brew.png', 0)
            ]
            cursor.executemany(
                "INSERT INTO coffees (name, description, image, votes) VALUES (?, ?, ?, ?)",
                sample_coffees
            )
            print("Database seeded with sample coffee items.")
        
        conn.commit()
    finally:
        conn.close()

def get_all_coffees():
    """
    Retrieves all coffees from the database.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM coffees")
        rows = cursor.fetchall()
        return [dict(row) for row in rows]
    finally:
        conn.close()

def vote_coffee(coffee_id):
    """
    Increments the vote count of the specified coffee by 1.
    Returns the new vote count, or None if the coffee doesn't exist.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("UPDATE coffees SET votes = votes + 1 WHERE id = ?", (coffee_id,))
        conn.commit()
        
        # Fetch the updated vote count
        cursor.execute("SELECT votes FROM coffees WHERE id = ?", (coffee_id,))
        row = cursor.fetchone()
        return row[0] if row else None
    finally:
        conn.close()

def get_stats():
    """
    Calculates and returns statistics: total coffees, total votes, and the top-rated coffee.
    """
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        # Total coffees
        cursor.execute("SELECT COUNT(*) FROM coffees")
        total_coffees = cursor.fetchone()[0]
        
        # Total votes
        cursor.execute("SELECT SUM(votes) FROM coffees")
        total_votes = cursor.fetchone()[0] or 0
        
        # Highest rated coffee
        cursor.execute("SELECT * FROM coffees ORDER BY votes DESC, name ASC LIMIT 1")
        top_row = cursor.fetchone()
        top_rated = dict(top_row) if top_row else None
        
        return {
            "total_coffees": total_coffees,
            "total_votes": total_votes,
            "top_rated": top_rated
        }
    finally:
        conn.close()
