
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./FindAdvisors.css";

function FindAdvisors() {
  const [advisors, setAdvisors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    const fetchAdvisors = async () => {
      try {
        const response = await api.get("/advisors");

        // Handle both array and object API responses
        const data = Array.isArray(response.data)
          ? response.data
          : response.data.advisors || [];

        setAdvisors(data);
      } catch (error) {
        console.error("Failed to fetch advisors:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAdvisors();
  }, []);

  const filteredAdvisors = advisors.filter((advisor) =>
    `${advisor.fullName || ""} ${advisor.specialization || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="find-advisors-page">

      {/* Header */}
      <div className="find-advisors-header">
        <div>
          <h1>Find Your Advisor</h1>
          <p>
            Connect with experienced mentors to guide your journey.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="advisor-search">
        <Search size={20} />

        <input
          type="text"
          placeholder="Search by name or specialization..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Advisor Listing */}
      {loading ? (
        <p>Loading advisors...</p>
      ) : filteredAdvisors.length === 0 ? (
        <p>No advisors found.</p>
      ) : (
        <div className="advisors-grid">
          {filteredAdvisors.map((advisor) => (
            <div className="advisor-card" key={advisor._id}>

              <h3>{advisor.fullName}</h3>

              <p>
                {advisor.specialization || "Academic Advisor"}
              </p>

              <button
                onClick={() =>
                  navigate(`/advisor/${advisor._id}`)
                }
              >
                View Profile
              </button>

            </div>
          ))}
        </div>
      )}

    </div>
  );
}

export default FindAdvisors;
