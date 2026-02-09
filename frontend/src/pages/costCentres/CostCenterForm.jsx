import { useState } from "react";
import { X, Building2 } from "lucide-react";
import { createCostCentre } from "../../utils/cost-centresApi";

export default function CreateCostCentre({ onClose }) {
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    description: "",
    annualBudget: "",
    budgetCurrency: "USD",
    managerId: "",
    parentCostCentreId: "",
    displayOrder: 0,
    isActive: true,
  });

  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData({
      ...formData,
      [name]: type === "number" ? Number(value) : value,
    });
  };

const handleSubmit = async () => {
  if (!formData.code || !formData.name) {
    alert("Code and Name are required");
    return;
  }

  const payload = {
    ...formData,
    annualBudget: formData.annualBudget
      ? Number(formData.annualBudget)
      : null,
    managerId: formData.managerId || null,
    parentCostCentreId: formData.parentCostCentreId || null,
  };

 

  try {
    setSaving(true);
    const res = await createCostCentre(payload);
 
    onClose();
  } catch (err) {
    console.error(" FRONTEND: create failed =>", err);
    alert("Failed to create cost centre");
  } finally {
    setSaving(false);
  }
};


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white w-full max-w-3xl rounded-xl shadow-lg">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div className="flex items-center gap-2">
            <Building2 className="text-indigo-600" />
            <h2 className="text-lg font-semibold">New Cost Centre</h2>
          </div>
          <button onClick={onClose}>
            <X className="w-5 h-5 text-gray-500 hover:text-gray-800" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* Code & Name */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-1">
                Code <span className="text-red-500">*</span>
              </label>
              <input
                name="code"
                value={formData.code}
                onChange={handleChange}
                placeholder="e.g. CC_ENGINEERING"
                className="w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Name <span className="text-red-500">*</span>
              </label>
              <input
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Engineering"
                className="w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              className="w-full rounded-lg border px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Budget */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-1">
                Annual Budget
              </label>
              <div className="flex gap-2">
                <select
                  name="budgetCurrency"
                  value={formData.budgetCurrency}
                  onChange={handleChange}
                  className="border rounded-lg px-3 py-2 text-sm"
                >
                  <option>USD</option>
                  <option>INR</option>
                </select>
                <input
                  type="number"
                  name="annualBudget"
                  value={formData.annualBudget}
                  onChange={handleChange}
                  className="flex-1 rounded-lg border px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Display Order
              </label>
              <input
                type="number"
                name="displayOrder"
                value={formData.displayOrder}
                onChange={handleChange}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Status
            </label>
            <div className="flex gap-6 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={formData.isActive}
                  onChange={() =>
                    setFormData({ ...formData, isActive: true })
                  }
                />
                Active
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  checked={!formData.isActive}
                  onChange={() =>
                    setFormData({ ...formData, isActive: false })
                  }
                />
                Inactive
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 border rounded"
            disabled={saving}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="px-4 py-2 bg-indigo-600 text-white rounded disabled:opacity-50"
          >
            {saving ? "Saving..." : "Create Cost Centre"}
          </button>
        </div>
      </div>
    </div>
  );
}
