import os
from flask import Flask, send_from_directory
from flask_cors import CORS
from models import init_db
from routes import api_bp

# Initialize Flask app — serve frontend static files from the 'frontend' folder
app = Flask(__name__, static_folder='../frontend', static_url_path='')
CORS(app)  # Enable CORS for all routes

# Register the API blueprint
app.register_blueprint(api_bp)

@app.route('/')
def serve_frontend():
    """Serves the main dashboard page."""
    return app.send_static_file('index.html')

@app.route('/assets/<path:filename>')
def serve_assets(filename):
    """Serves coffee images from the frontend/assets directory."""
    assets_dir = os.path.join(os.path.dirname(__file__), '..', 'frontend', 'assets')
    return send_from_directory(assets_dir, filename)

if __name__ == '__main__':
    # Initialize the database (create tables + seed data if empty)
    init_db()
    print("=" * 50)
    print("  [*] Coffee Rating Application")
    print("  Backend running at: http://127.0.0.1:5000")
    print("=" * 50)

    # Run the Flask development server
    app.run(host='127.0.0.1', port=5000, debug=True)
