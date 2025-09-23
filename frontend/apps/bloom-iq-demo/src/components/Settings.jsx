import {useState, useEffect} from 'react'

import { Mock_Presets } from '../data';

function Settings() {

  const [presets, setPresets] = useState(Mock_Presets);
  const [successMessage, setSuccessMessage] = useState('');

	const [showModal, setShowModal] = useState(false);

  // Load presets from localStorage on component mount
  useEffect(() => {
    const savedPresets = localStorage.getItem('bloomiq_profiles');
    if (savedPresets) {
      try {
        const parsedPresets = JSON.parse(savedPresets);
        setPresets(parsedPresets);
      } catch (error) {
        console.error('Error parsing saved presets:', error);
        // Use default presets if parsing fails
        setPresets(Mock_Presets);
      }
    }
  }, []);

  // TO-DO: Add image to settings button
	  return (
		<div className="flex items-center justify-center">
		  <button
        onClick={() => setShowModal(true)}
        className="absolute bottom-0 left-0 m-10 px-4 py-2 text-black rounded-lg bg-slate-200 hover:bg-slate-100"
		  >
			Settings
		  </button>

		  {showModal && (
			<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
			  <div className="bg-white rounded-xl shadow-lg p-6 w-4/5 max-w-4xl relative max-h-[90vh] overflow-y-auto">

          <h2 className="text-xl font-semibold mb-4">Bloom Taxonomy Profiles</h2>

          <p className="mb-6 text-gray-600">Set target percentages for each Bloom's taxonomy level. These profiles will be available in the Analytics page for comparison.</p>

          <Table presets={presets} setPresets={setPresets}></Table>

          {successMessage && (
            <div className="mt-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded">
              {successMessage}
            </div>
          )}

          <div className="flex justify-between mt-6">
            <button
              onClick={() => setShowModal(false)}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
            >
              Close
            </button>
            <div className="space-x-2">
              <button
                onClick={() => resetToDefaults(setPresets)}
                className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
              >
                Reset to Defaults
              </button>
              <button
                onClick={() => applyPresets(presets, setSuccessMessage)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Save Profiles
              </button>
            </div>
          </div>
			  </div>
			</div>
		  )}
		</div>
	  );

}

export function Table({presets, setPresets}) {

  const levels = ["Remember", "Understand", "Apply", "Analyze", "Evaluate", "Create"]

  // Calculate column totals for validation
  const getColumnTotal = (preset) => {
    return Object.values(preset.targets).reduce((sum, value) => sum + (value || 0), 0);
  };

  return (

  <div className="overflow-x-auto">
    <table className="table-auto border-collapse w-full">
      <thead>
        <tr>
          <th className="font-semibold bg-gray-100 px-4 py-3 border text-left">Level</th>
          { presets.map(c => (
            <th className="font-semibold bg-gray-100 px-4 py-3 border text-center" key={c.label}>
              <div className="mb-1">{c.label}</div>
              <div className={`text-xs ${
                getColumnTotal(c) === 100 ? 'text-green-600' : 'text-red-600'
              }`}>
                Total: {getColumnTotal(c)}%
              </div>
            </th>
          )) }
        </tr>
      </thead>
      <tbody>
        {levels.map(l => (
          <tr key={l}>
            <th className="font-semibold bg-gray-50 px-4 py-3 text-left border">{l}</th>
            {presets.map(r => (
              <td className="border px-4 py-3 text-center" key={r.label+" "+l}>
                <input
                  value={r.targets[l] || 0}
                  type='number'
                  min="0"
                  max="100"
                  className='w-16 text-center py-2 px-2 border border-gray-400 rounded bg-white text-gray-900 font-medium focus:border-blue-500 focus:ring-2 focus:ring-blue-200'
                  onChange={(e) => {handleInputChange(presets, setPresets, r.label, l, parseInt(e.target.value, 10) || 0)}}
                />
                <span className="text-xs text-gray-500 ml-1">%</span>
              </td>
            ))}
          </tr>
        ))}

        {/* Total row */}
        <tr className="bg-gray-100 font-semibold">
          <th className="px-4 py-3 text-left border">Total</th>
          {presets.map(preset => (
            <td className={`px-4 py-3 text-center border font-semibold ${
              getColumnTotal(preset) === 100 ? 'text-green-600' : 'text-red-600'
            }`} key={preset.label+"_total"}>
              {getColumnTotal(preset)}%
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  </div>
  )

}

function handleInputChange(presets, setPresets, colLabel, levelLabel, value) {
  // Ensure value is between 0 and 100
  const clampedValue = Math.max(0, Math.min(100, value));

  const updatedPresets = presets.map((item) => {
    if (item.label === colLabel) {
      return {
        ...item,
        targets: {
          ...item.targets,
          [levelLabel]: clampedValue,
        },
      };
    }
    return item;
  });

  setPresets(updatedPresets);
}

function applyPresets(presets, setSuccessMessage) {
  try {
    // Validate that all profiles have totals of 100%
    const invalidProfiles = presets.filter(preset => {
      const total = Object.values(preset.targets).reduce((sum, value) => sum + (value || 0), 0);
      return total !== 100;
    });

    if (invalidProfiles.length > 0) {
      alert(`Warning: The following profiles don't total 100%: ${invalidProfiles.map(p => p.label).join(', ')}. Please adjust the values.`);
      return;
    }

    // Store in localStorage
    localStorage.setItem('bloomiq_profiles', JSON.stringify(presets));

    setSuccessMessage('Profiles saved successfully!');

    // Clear success message after 3 seconds
    setTimeout(() => {
      setSuccessMessage('');
    }, 3000);

    console.log('Profiles saved to localStorage:', presets);
  } catch (error) {
    console.error('Error saving presets:', error);
    alert('Error saving profiles. Please try again.');
  }
}

function resetToDefaults(setPresets) {
  if (confirm('Are you sure you want to reset all profiles to default values? This will overwrite your current settings.')) {
    setPresets(Mock_Presets);
  }
}

// Export function to get profiles for use in other components
export function getProfiles() {
  const savedPresets = localStorage.getItem('bloomiq_profiles');
  if (savedPresets) {
    try {
      return JSON.parse(savedPresets);
    } catch (error) {
      console.error('Error parsing saved presets:', error);
      return Mock_Presets;
    }
  }
  return Mock_Presets;
}

export default Settings;