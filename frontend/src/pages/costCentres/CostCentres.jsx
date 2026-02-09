import React, { useState, useEffect } from "react";
import { Edit, Trash2, Eye } from "lucide-react";
import CreateCostCentre from "./CostCenterForm";
import { useNavigate } from "react-router-dom";
import {
  getCostCentres,
  deleteCostCentre,
} from "../../utils/cost-centresApi";

const CostCentres = () => {
  const [openModal, setOpenModal] = useState(false);
  const [search, setSearch] = useState("");
  const [costCentres, setCostCentres] = useState([]);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

  useEffect(() => {
    loadCostCentres();
  }, []);

const loadCostCentres = async () => {
  try {
    const data = await getCostCentres(); 
    setCostCentres(Array.isArray(data) ? data : []);
  } finally {
    setLoading(false);
  }
};


  const handleDelete = async (id) => {
    if (!window.confirm("Deactivate this cost centre?")) return;
    await deleteCostCentre(id);
    loadCostCentres();
  };

  const filteredData = costCentres.filter(
    (item) =>
      item.code.toLowerCase().includes(search.toLowerCase()) ||
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-semibold">Cost Centres</h2>
          <p className="text-sm text-gray-500">
            Manage cost centres for project financial tracking
          </p>
        </div>

        <button
          onClick={() => setOpenModal(true)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-md text-sm"
        >
          + Add Cost Centre
        </button>
      </div>

      {/* Search */}
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by code, name, or description..."
        className="w-full mb-4 rounded-md border px-4 py-2 text-sm"
      />

      {/* Table */}
      {!loading && (
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-100 text-sm">
              <tr>
                <th className="px-4 py-3 text-left ">Code</th>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Description</th>
                <th className="px-4 py-3 text-left">Budget</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Order</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y text-sm">
              {filteredData.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3">{item.code}</td>
                  <td className="px-4 py-3 font-medium">{item.name}</td>
                  <td className="px-4 py-3">{item.description}</td>
                  <td className="px-4 py-3">{item.annualBudget ?? "-"}</td>

                  <td className="px-4 py-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs ${
                        item.isActive
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {item.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td className="px-4 py-3">{item.displayOrder}</td>

                  <td className="px-4 py-3 flex gap-2 justify-center">
                    <button
                      onClick={() =>
                        navigate(`/cost-centres/${item.id}/view`)
                      }
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      onClick={() =>
                        navigate(`/cost-centres/${item.id}/edit`)
                      }
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="text-red-600"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL */}
      {openModal && (
        <CreateCostCentre
          onClose={() => {
            setOpenModal(false);
            loadCostCentres();
          }}
        />
      )}
    </div>
  );
};

export default CostCentres;
