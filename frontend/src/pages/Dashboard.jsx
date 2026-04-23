import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";
const API = `${API_BASE}/api/items`;

export default function Dashboard() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    itemName: "",
    description: "",
    type: "Lost",
    location: "",
    date: "",
    contactInfo: "",
  });

  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const headers = useMemo(
    () => ({ Authorization: `Bearer ${token}` }),
    [token]
  );

  const fetchItems = async () => {
    try {
      const res = await axios.get(API);
      setItems(res.data);
    } catch (err) {
      alert(err.response?.data?.message || "Error fetching items");
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  const resetForm = () => {
    setForm({
      itemName: "",
      description: "",
      type: "Lost",
      location: "",
      date: "",
      contactInfo: "",
    });
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (editId) {
        await axios.put(`${API}/${editId}`, form, { headers });
        setEditId(null);
      } else {
        await axios.post(API, form, { headers });
      }

      resetForm();
      await fetchItems();
    } catch (err) {
      alert(err.response?.data?.message || "Error saving item");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this item?")) {
      return;
    }

    try {
      await axios.delete(`${API}/${id}`, { headers });
      await fetchItems();
    } catch (err) {
      alert(err.response?.data?.message || "Error deleting item");
    }
  };

  const handleEdit = (item) => {
    setEditId(item._id);
    setForm({
      itemName: item.itemName,
      description: item.description,
      type: item.type,
      location: item.location,
      date: item.date?.slice(0, 10) || "",
      contactInfo: item.contactInfo,
    });
  };

  const handleSearch = async () => {
    if (!search.trim()) {
      fetchItems();
      return;
    }

    try {
      const res = await axios.get(`${API}/search?name=${encodeURIComponent(search)}`);
      setItems(res.data);
    } catch (err) {
      alert(err.response?.data?.message || "Search failed");
    }
  };

  const handleCancelEdit = () => {
    setEditId(null);
    resetForm();
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  return (
    <div className="container mt-4 mb-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h3 className="mb-0">Lost and Found Dashboard</h3>
        <button className="btn btn-danger" onClick={handleLogout}>
          Logout
        </button>
      </div>

      <div className="card p-4 mb-4 shadow-sm">
        <h5>{editId ? "Edit Item" : "Report Item"}</h5>

        <form onSubmit={handleSubmit} className="row g-2">
          <div className="col-md-4">
            <input
              className="form-control"
              name="itemName"
              placeholder="Item Name"
              value={form.itemName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="col-md-4">
            <input
              className="form-control"
              name="location"
              placeholder="Location"
              value={form.location}
              onChange={handleChange}
              required
            />
          </div>

          <div className="col-md-4">
            <select
              className="form-select"
              name="type"
              value={form.type}
              onChange={handleChange}
            >
              <option>Lost</option>
              <option>Found</option>
            </select>
          </div>

          <div className="col-md-6">
            <input
              className="form-control"
              name="description"
              placeholder="Description"
              value={form.description}
              onChange={handleChange}
              required
            />
          </div>

          <div className="col-md-3">
            <input
              className="form-control"
              name="date"
              type="date"
              value={form.date}
              onChange={handleChange}
              required
            />
          </div>

          <div className="col-md-3">
            <input
              className="form-control"
              name="contactInfo"
              placeholder="Contact Info"
              value={form.contactInfo}
              onChange={handleChange}
              required
            />
          </div>

          <div className="col-12">
            <button className="btn btn-primary me-2" type="submit" disabled={saving}>
              {saving ? "Saving..." : editId ? "Update Item" : "Add Item"}
            </button>

            {editId && (
              <button className="btn btn-secondary" type="button" onClick={handleCancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="input-group mb-4">
        <input
          className="form-control"
          placeholder="Search by item name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="btn btn-outline-secondary" onClick={handleSearch}>
          Search
        </button>
        <button
          className="btn btn-outline-danger"
          onClick={() => {
            setSearch("");
            fetchItems();
          }}
        >
          Clear
        </button>
      </div>

      <div className="table-responsive">
        <table className="table table-bordered table-hover align-middle">
          <thead className="table-dark">
            <tr>
              <th>Item</th>
              <th>Type</th>
              <th>Location</th>
              <th>Date</th>
              <th>Contact</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan="6" className="text-center">
                  No items found.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item._id}>
                  <td>
                    {item.itemName}
                    <br />
                    <small>{item.description}</small>
                  </td>
                  <td>
                    <span className={`badge ${item.type === "Lost" ? "bg-danger" : "bg-success"}`}>
                      {item.type}
                    </span>
                  </td>
                  <td>{item.location}</td>
                  <td>{item.date?.slice(0, 10)}</td>
                  <td>{item.contactInfo}</td>
                  <td>
                    <button
                      className="btn btn-sm btn-warning me-2"
                      onClick={() => handleEdit(item)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => handleDelete(item._id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}