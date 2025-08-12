import React, { useEffect, useRef, useState } from "react";
import "./Dashboard.css";
import DrawingCard from "./DrawingCard";
import PdfViewer from "./PdfViewer";
import { useLocation } from "react-router-dom";

export default function Dashboard() {
  const location = useLocation();
  const fileInputRef = useRef(null);
  const [user, setUser] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);

  const [pdfs, setPdfs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const itemsPerPage = 12;

  const [form, setForm] = useState({
    itemNumber: "",
    description: "",
    pdfFile: null,
    status: [],
    bolt_hole_size: "",
    bolt_pattern: "",
    bolt_circle_diameter: "",
    bolt_hole_style: "",
  });

  const totalPages = Math.ceil(pdfs.length / itemsPerPage);
  const currentItems = pdfs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    fetchAndShowPdfs();

    const userParam = new URLSearchParams(location.search).get("user");
    if (userParam) {
      try {
        setUser(JSON.parse(decodeURIComponent(userParam)));
      } catch (error) {
        console.error("User parsing failed:", error);
      }
    }
  }, []);

  const fetchAndShowPdfs = async (filters = {}) => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams(filters).toString();
      const url = `http://localhost:3000/${
        params ? "filter-pdfs-azure?" + params : "all-pdfs-azure"
      }`;
      const res = await fetch(url);
      if (
        !res.ok ||
        !res.headers.get("content-type")?.includes("application/json")
      )
        throw new Error();
      const data = await res.json();
      setPdfs(data.pdfs || []);
    } catch (err) {
      console.error("Error fetching PDFs:", err);
      setPdfs([]);
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setForm({
      itemNumber: "",
      description: "",
      pdfFile: null,
      status: [],
      bolt_hole_size: "",
      bolt_pattern: "",
      bolt_circle_diameter: "",
      bolt_hole_style: "",
    });
    setEditItem(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleUploadOrEdit = async (e) => {
    e.preventDefault();
    if (!form.pdfFile && !editItem?.pdf) {
      return alert("📎 Please select a PDF file to upload or edit.");
    }

    setIsLoading(true);
    const formData = new FormData();
    formData.append("email", user?.mail || "");
    formData.append("description", form.description);
    formData.append("status", form.status.join(","));
    formData.append("bolt_hole_size", form.bolt_hole_size);
    formData.append("bolt_pattern", form.bolt_pattern);
    formData.append("bolt_circle_diameter", form.bolt_circle_diameter);
    formData.append("bolt_hole_style", form.bolt_hole_style);
    formData.append("itemNumber", form.itemNumber);

    if (editItem) {
      formData.append("id", editItem.id);
      formData.append("blobUrl", editItem.pdf);
    }

    if (form.pdfFile) {
      formData.append("pdf", form.pdfFile);
    }

    try {
      const endpoint = editItem ? "edit-pdf-azure" : "upload-pdf-azure";
      const response = await fetch(`http://localhost:3000/${endpoint}`, {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        alert(
          editItem ? "✅ Updated successfully." : "✅ Uploaded successfully."
        );
        resetForm();
        fetchAndShowPdfs();
      } else {
        const result = await response.json();
        alert(
          `❌ ${editItem ? "Edit" : "Upload"} failed: ${
            result?.message || "Server error."
          }`
        );
      }
    } catch (err) {
      console.error(err);
      alert(`❌ ${editItem ? "Edit" : "Upload"} failed.`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const filters = {};
    Object.entries(form).forEach(([key, value]) => {
      if (Array.isArray(value) && value.length > 0)
        filters[key] = value.join(",");
      else if (typeof value === "string" && value.trim() !== "")
        filters[key] = value;
    });
    fetchAndShowPdfs(filters);
  };

  const handleLogout = () => {
    window.location.href =
      "https://login.microsoftonline.com/common/oauth2/v2.0/logout?post_logout_redirect_uri=http://localhost:3001/login";
  };

  return (
    <>
      {isLoading && (
        <div className="overlay-loader">
          <div className="spinner" />
          <p style={{ color: "#fff", marginTop: "10px" }}>Loading...</p>
        </div>
      )}
      <div className="dashboard">
        <aside className="sidebar">
          <div className="user-info">
            <div className="avatar">L</div>
            <h3>{user?.displayName}</h3>
            <p>System Engineer</p>
          </div>

          <form className="upload-form" onSubmit={handleUploadOrEdit}>
            <h4>{editItem ? "Edit" : "Upload"}</h4>
            <input
              type="text"
              placeholder="Item Number"
              // readOnly={!isEditMode}
              value={form.itemNumber}
              onChange={(e) => setForm({ ...form, itemNumber: e.target.value })}
            />
            <input
              type="text"
              placeholder="Description"
              // readOnly={!isEditMode}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
            <input
              type="file"
              accept="application/pdf"
              // readOnly={!isEditMode}
              ref={fileInputRef}
              onChange={(e) => setForm({ ...form, pdfFile: e.target.files[0] })}
            />

            <div className="status-section">
              <p>Status</p>
              <div style={{ display: "flex" }}>
                {["active", "slow moving", "archive"].map((status) => (
                  <label key={status}>
                    <input
                      type="checkbox"
                      checked={form.status.includes(status)}
                      onChange={(e) => {
                        const updated = e.target.checked
                          ? [...form.status, status]
                          : form.status.filter((s) => s !== status);
                        setForm({ ...form, status: updated });
                      }}
                    />
                    {status}
                  </label>
                ))}
              </div>
            </div>

            <div className="bolt-section">
              <div className="bolt-row">
                <input
                  type="text"
                  placeholder="Bolt Hole Size"
                  value={form.bolt_hole_size}
                  // readOnly={!isEditMode}
                  onChange={(e) =>
                    setForm({ ...form, bolt_hole_size: e.target.value })
                  }
                />
                <input
                  type="text"
                  placeholder="Bolt Hole Pattern"
                  value={form.bolt_pattern}
                  // readOnly={!isEditMode}
                  onChange={(e) =>
                    setForm({ ...form, bolt_pattern: e.target.value })
                  }
                />
              </div>
              <div className="bolt-row">
                <input
                  type="text"
                  placeholder="Bolt Circle Diameter"
                  // readOnly={!isEditMode}
                  value={form.bolt_circle_diameter}
                  onChange={(e) =>
                    setForm({ ...form, bolt_circle_diameter: e.target.value })
                  }
                />
                <input
                  type="text"
                  placeholder="Bolt Hole Style"
                  // readOnly={!isEditMode}
                  value={form.bolt_hole_style}
                  onChange={(e) =>
                    setForm({ ...form, bolt_hole_style: e.target.value })
                  }
                />
              </div>
            </div>

            <button type="submit">{editItem ? "✏️ Update" : "⬆ Upload"}</button>
            <button type="button" onClick={handleSearch}>
              🔍 Search
            </button>
            <button type="button" onClick={handleLogout}>
              Log Out
            </button>
          </form>
        </aside>

        <main className="content-area">
          {selectedItem ? (
            <div className="pdf-viewer">
              <div className="pdf-header">
                <button
                  className="back-btn"
                  onClick={() => {
                    setSelectedItem(null);
                    resetForm();
                  }}
                >
                  ← Back
                </button>
                <h3>{selectedItem.title}</h3>
              </div>
              <PdfViewer pdfUrl={selectedItem.pdf} />
            </div>
          ) : (
            <>
              <div className="content-grid">
                {currentItems.map((item, index) => (
                  <DrawingCard
                    key={item.pdf_record_id || index}
                    item={{
                      id: item.pdf_record_id || index,
                      title: item.pdf_name || `Untitled-${index + 1}`,
                      pdf:
                        item.blobUrl ||
                        `data:application/pdf;base64,${item.pdf_base64}`,
                      createddate: item.uploadedAt || "N/A",
                      description: item.description || "",
                      status: item.status || "",
                      itemNumber: item.itemNumber || "",
                      bolt_hole_size: item.bolt_hole_size || "",
                      bolt_pattern: item.bolt_pattern || "",
                      bolt_circle_diameter: item.bolt_circle_diameter || "",
                      bolt_hole_style: item.bolt_hole_style || "",
                    }}
                    onClick={(clickedItem) => {
                      setSelectedItem(clickedItem);
                      setEditItem(clickedItem);
                      setIsEditMode(false);
                      setForm({
                        itemNumber: clickedItem.itemNumber || "",
                        description: clickedItem.description || "",
                        pdfFile: null,
                        status: Array.isArray(clickedItem.status)
                          ? clickedItem.status
                          : clickedItem.status?.split(",") || [],
                        bolt_hole_size: clickedItem.bolt_hole_size || "",
                        bolt_pattern: clickedItem.bolt_pattern || "",
                        bolt_circle_diameter:
                          clickedItem.bolt_circle_diameter || "",
                        bolt_hole_style: clickedItem.bolt_hole_style || "",
                      });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    onEdit={(editedItem) => {
                      setSelectedItem(editedItem);
                      setEditItem(editedItem);
                      setIsEditMode(true);
                      setForm({
                        itemNumber: editedItem.itemNumber || "",
                        description: editedItem.description || "",
                        pdfFile: null,
                        status: Array.isArray(editedItem.status)
                          ? editedItem.status
                          : editedItem.status?.split(",") || [],
                        bolt_hole_size: editedItem.bolt_hole_size || "",
                        bolt_pattern: editedItem.bolt_pattern || "",
                        bolt_circle_diameter:
                          editedItem.bolt_circle_diameter || "",
                        bolt_hole_style: editedItem.bolt_hole_style || "",
                      });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  />
                ))}
              </div>
              <div className="pagination">
                <button
                  onClick={() => setCurrentPage((p) => p - 1)}
                  disabled={currentPage === 1}
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, index) => (
                  <button
                    key={index + 1}
                    onClick={() => setCurrentPage(index + 1)}
                    className={currentPage === index + 1 ? "active" : ""}
                  >
                    {index + 1}
                  </button>
                ))}
                <button
                  onClick={() => setCurrentPage((p) => p + 1)}
                  disabled={currentPage === totalPages}
                >
                  Next
                </button>
              </div>
            </>
          )}
        </main>
      </div>
    </>
  );
}
