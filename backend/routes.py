from flask import Blueprint, jsonify, request
from models import get_all_coffees, vote_coffee, get_stats

api_bp = Blueprint('api', __name__, url_prefix='/api')

@api_bp.route('/coffees', methods=['GET'])
def get_coffees():
    """
    GET /api/coffees
    Returns a list of all coffees in the database.
    """
    try:
        coffees = get_all_coffees()
        return jsonify(coffees), 200
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@api_bp.route('/vote', methods=['POST'])
def vote():
    """
    POST /api/vote
    Expects JSON body like {"coffee_id": 1}.
    Increments the vote count for the given coffee ID and returns the updated count.
    """
    try:
        data = request.get_json()
        if not data or 'coffee_id' not in data:
            return jsonify({"success": False, "error": "Missing 'coffee_id' in request body."}), 400
        
        coffee_id = data['coffee_id']
        new_votes = vote_coffee(coffee_id)
        
        if new_votes is None:
            return jsonify({"success": False, "error": f"Coffee with ID {coffee_id} not found."}), 404
            
        return jsonify({
            "success": True,
            "new_votes": new_votes
        }), 200
        
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@api_bp.route('/stats', methods=['GET'])
def get_dashboard_stats():
    """
    GET /api/stats
    Returns the statistics (total coffees, total votes, top rated coffee)
    and the list of coffees sorted by votes descending for the leaderboard.
    """
    try:
        stats = get_stats()
        coffees = get_all_coffees()
        # Sort by votes descending, then name alphabetical
        leaderboard = sorted(coffees, key=lambda x: (-x['votes'], x['name']))
        
        return jsonify({
            "total_coffees": stats["total_coffees"],
            "total_votes": stats["total_votes"],
            "top_rated": stats["top_rated"],
            "leaderboard": leaderboard
        }), 200
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
