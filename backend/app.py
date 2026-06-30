import os
from flask import Flask
from flask_cors import CORS
from models import init_db
from routes import api_bp

# Initialize Flask app - serve frontend static files from the 'frontend' folder
app = Flask(__name__, static_folder='../frontend', static_url_path='')
CORS(app)  # Enable CORS

# Configure database connection
db_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'database.db')
app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{db_path}'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Initialize the database (creates tables and seeds data if empty)
init_db(app)

# Register the API blueprint (which serves /members and /members/<id>)
app.register_blueprint(api_bp)

@app.route('/')
def serve_frontend():
    """Serves the main dashboard page."""
    return app.send_static_file('index.html')

if __name__ == '__main__':
    print("=" * 50)
    print("  [*] Team Availability Tracker")
    print("  Backend running at: http://127.0.0.1:5000")
    print("=" * 50)

    # Run the Flask development server
    app.run(host='127.0.0.1', port=5000, debug=True)
