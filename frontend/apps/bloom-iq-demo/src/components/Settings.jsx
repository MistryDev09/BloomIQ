import { useState, useEffect } from 'react'
import { Mock_Presets } from '../data';

/*
  Settings component allows users to define and manage Bloom's taxonomy profiles.
  Profiles consist of target percentages for each taxonomy level and are saved in localStorage.
  Users can add, edit, and reset profiles to default values.
*/
function Settings() {
  const [presets, setPresets] = useState(Mock_Presets);
  const [successMessage, setSuccessMessage] = useState('');
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const savedPresets = localStorage.getItem('bloomiq_profiles');
    if (savedPresets) {
      try {
        setPresets(JSON.parse(savedPresets));
      } catch {
        setPresets(Mock_Presets);
      }
    }
  }, []);

  return (
    <div className="flex items-center justify-center">
      <button
        onClick={() => setShowModal(true)} // shows the settings as a modal
        className="absolute bottom-0 left-0 m-10 px-5 py-2 rounded-lg bg-slate-200 text-gray-900 font-medium hover:bg-slate-100 transition"
      >
        Settings
      </button>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl p-8 w-11/12 max-w-5xl max-h-[90vh] overflow-y-auto relative">
            
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Bloom Profiles</h2>
            <p className="mb-6 text-gray-600 text-sm">
              Set target percentages for each Bloom’s taxonomy level. Profiles are available in Analytics for comparison.
            </p>

            <Table presets={presets} setPresets={setPresets} />

            {successMessage && (
              <div className="mt-6 p-3 rounded-lg border border-green-200 bg-green-50 text-green-700 text-sm">
                {successMessage}
              </div>
            )}

            <div className='text-black p-3'>Download User Manual here:
              <a href="bloomiq/src/assets/pdf/BloomIQ_User_Manual.pdf" target="_blank" rel="noopener noreferrer" className="text-blue-600 underline mb-4">BloomIQ User Manual</a>
            </div>

            <div className="flex justify-end gap-3 mt-8">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 font-medium hover:bg-gray-200 transition"
              >
                Close
              </button>
              <button
                onClick={() => resetToDefaults(setPresets)}
                className="px-4 py-2 rounded-lg bg-orange-500 text-white font-medium hover:bg-orange-600 transition"
              >
                Reset
              </button>
              <button
                onClick={() => applyPresets(presets, setSuccessMessage)}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/*
  Table component renders the editable table for Bloom's taxonomy profiles.
  It uses the native HTML table element for better accessibility and responsiveness.
  It also does validation to ensure each profile sums to 100%.
*/
export function Table({ presets, setPresets }) {
  const levels = ["Knowledge", "Comprehension", "Application", "Analysis", "Evaluation", "Synthesis"];

  const getColumnTotal = (preset) =>
    Object.values(preset.targets).reduce((sum, value) => sum + (value || 0), 0);

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50">
            <th className="px-4 py-3 text-left font-semibold text-gray-700">Level</th>
            {presets.map((c) => (
              <th key={c.label} className="px-4 py-3 text-center font-semibold text-gray-700">
                <div>{c.label}</div>
                <div
                  className={`text-xs ${
                    getColumnTotal(c) === 100 ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {getColumnTotal(c)}%
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {levels.map((l) => (
            <tr key={l} className="odd:bg-white even:bg-gray-50">
              <th className="px-4 py-3 text-left font-medium text-gray-700">{l}</th>
              {presets.map((r) => (
                <td key={r.label + " " + l} className="px-4 py-3 text-center">
                  <div className="flex items-center justify-center">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={r.targets[l] || 0}
                      onChange={(e) =>
                        handleInputChange(
                          presets,
                          setPresets,
                          r.label,
                          l,
                          parseInt(e.target.value, 10) || 0
                        )
                      }
                      className="w-16 text-center py-1.5 px-2 border border-gray-300 rounded-md bg-white text-gray-900 font-medium focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                    />
                    <span className="ml-1 text-gray-500">%</span>
                  </div>
                </td>
              ))}
            </tr>
          ))}

          <tr className="bg-gray-100 font-semibold">
            <th className="px-4 py-3 text-left text-gray-700">Total</th>
            {presets.map((preset) => (
              <td
                key={preset.label + "_total"}
                className={`px-4 py-3 text-center ${
                  getColumnTotal(preset) === 100 ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {getColumnTotal(preset)}%
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function handleInputChange(presets, setPresets, colLabel, levelLabel, value) {
  const clampedValue = Math.max(0, Math.min(100, value));
  const updatedPresets = presets.map((item) =>
    item.label === colLabel
      ? { ...item, targets: { ...item.targets, [levelLabel]: clampedValue } }
      : item
  );
  setPresets(updatedPresets);
}

function applyPresets(presets, setSuccessMessage) { 
  const invalid = presets.filter(
    (p) => Object.values(p.targets).reduce((sum, v) => sum + (v || 0), 0) !== 100
  );
  if (invalid.length > 0) {
    alert(`Profiles not valid: ${invalid.map((p) => p.label).join(', ')}`);
    return;
  }
  localStorage.setItem('bloomiq_profiles', JSON.stringify(presets));
  setSuccessMessage('Profiles saved successfully!');
  setTimeout(() => setSuccessMessage(''), 3000);
}

function resetToDefaults(setPresets) { // reset to the stub data
  if (confirm('Reset all profiles to default values?')) {
    setPresets(Mock_Presets);
  }
}

export function getProfiles() {
  const saved = localStorage.getItem('bloomiq_profiles');
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      return Mock_Presets;
    }
  }
  return Mock_Presets;
}

export default Settings;
