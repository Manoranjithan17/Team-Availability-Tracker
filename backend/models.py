from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

class TeamMember(db.Model):
    """
    Model representing a team member in the 'team_members' table.
    """
    __tablename__ = 'team_members'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    role = db.Column(db.String(100), nullable=False)
    available = db.Column(db.Boolean, nullable=False, default=True)

    def to_dict(self):
        """Serializes the team member to a dictionary."""
        return {
            "id": self.id,
            "name": self.name,
            "role": self.role,
            "available": self.available
        }

def init_db(app):
    """
    Initializes the database, creates tables, and seeds sample data if empty.
    """
    db.init_app(app)
    with app.app_context():
        db.create_all()
        # Seed database if there are no members
        if TeamMember.query.count() == 0:
            sample_members = [
                TeamMember(name="John Doe", role="Frontend Developer", available=True),
                TeamMember(name="Jane Smith", role="Backend Developer", available=False),
                TeamMember(name="Michael Brown", role="UI Designer", available=True),
                TeamMember(name="Emily Davis", role="QA Engineer", available=False),
                TeamMember(name="Chris Wilson", role="Project Manager", available=True)
            ]
            db.session.bulk_save_objects(sample_members)
            db.session.commit()
            print("[*] Database seeded with sample team members.")
