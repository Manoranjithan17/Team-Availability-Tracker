from flask import Blueprint, jsonify, request
from models import TeamMember, db

api_bp = Blueprint('api', __name__)

@api_bp.route('/members', methods=['GET'])
def get_members():
    """
    GET /members
    Returns all team members.
    """
    try:
        members = TeamMember.query.all()
        return jsonify([member.to_dict() for member in members]), 200
    except Exception as e:
        return jsonify({"error": "Failed to fetch team members.", "details": str(e)}), 500

@api_bp.route('/members/<int:member_id>', methods=['PUT'])
def update_member(member_id):
    """
    PUT /members/<id>
    Updates only the availability status.
    Body:
    {
      "available": true
    }
    Returns updated user as JSON.
    """
    try:
        # Validate request is JSON
        if not request.is_json:
            return jsonify({"error": "Content-Type must be application/json."}), 400

        data = request.get_json()
        
        # Validate body contains 'available' field
        if 'available' not in data:
            return jsonify({"error": "Missing 'available' field in request body."}), 400
        
        available_val = data['available']
        
        # Validate 'available' is a boolean value
        if not isinstance(available_val, bool):
            return jsonify({"error": "Invalid value for 'available'. Must be a boolean (true/false)."}), 400

        # Query the member
        member = db.session.get(TeamMember, member_id)
        if not member:
            return jsonify({"error": f"Team member with ID {member_id} not found."}), 404

        # Update availability
        member.available = available_val
        db.session.commit()

        # Return updated member
        return jsonify(member.to_dict()), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"error": "An error occurred while updating the team member.", "details": str(e)}), 500
