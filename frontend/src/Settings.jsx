import {useState} from 'react'

import { Mock_Presets } from './mock_data/mock_presets';

export function Settings() {

  const [presets, setPresets] = useState(Mock_Presets);

	const [showModal, setShowModal] = useState(false);
	
  // TO-DO: Add image to settings button
	  return (
		<div className="flex items-center justify-center"> 
		  <button
        onClick={() => setShowModal(true)}
        className="absolute bottom-0 left-0 m-10 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
		  >
			Settings
		  </button>
	
		  {showModal && (
			// backdrop when clicked
			<div className="fixed inset-0 bg-white bg-opacity-50 flex items-center justify-center">
			  {/* modal box */}
			  <div className="bg-white rounded-xl shadow-lg p-6 w-96 relative">
          
          <h2 className="text-xl font-semibold mb-4">Settings</h2>
          <h3 className='text-lg font-semibold mb-2'>Presets</h3>
          
          <p className="mb-4">Set the target bloom values representing the percentage of desired levels</p>

          <Table presets={presets} setPresets={setPresets}></Table>

          <button
            onClick={() => setShowModal(false)}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Close
          </button>
          <button
            onClick={() => applyPresets(presets, setPresets)}
            className="px-4 py-2 m-2 text-black border rounded-lg hover:bg-amber-200"
          >
            Apply
          </button>
			  </div>
			</div>
		  )}
		</div>
	  );

}

export function Table({presets, setPresets}) { //TO-DO: validation that each colunm adds up to 100

  const levels = ["Remember", "Understand", "Apply", "Analyse", "Evaluate", "Create"]


  return (

  <table className="table-auto border-collapse">
  <thead>
    <tr>

      <th className="font-semibold bg-gray-100 px-4 py-2"></th>
      { presets.map(c => (

        <th className="font-semibold bg-gray-100 px-4 py-2" key={c.label}>{c.label}</th>

      )) }
      {console.log(presets)}

    </tr>
  </thead>
  <tbody>
    
    {levels.map(l => (

      <tr key={l}>
        <th className="font-semibold bg-gray-100 px-4 py-2 text-left" key={l}>{l}</th>
        
        {presets.map(r => (

          <td className="border border-gray-300 px-4 py-2" key={r.label+" "+l}>
            <input
              value={r.targets[l]} // target: {Remember: 0 , ...}
              name={r.label} // set to preset name for dynamic altering of state object
              type='number' 
              className='w-12 text-center'
              key={r.label}
              onChange={(e) => {handleInputChange(presets, setPresets, r.label, l, parseInt(e.target.value, 10))}}>
            </input>
          </td>


        ))}

      </tr>
      
    ))}

  </tbody>
</table>
  )

}

function handleInputChange(presets, setPresets, colLabel, levelLabel, value) {
  
  const updatedPresets = presets.map((item) => {
    if (item.label === colLabel) {
      return {
        ...item,
        targets: {
          ...item.targets,
          [levelLabel]: value, // dynamic key
        },
      };
    }
    return item; // keep unchanged
  });

  console.log(presets)

  setPresets(updatedPresets);

}

function applyPresets(presets, setPresets) {



  updatePresets(presets)

}

function updatePresets(presets) {

  fetch("http://localhost:5001/api/update_presets", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",   // tell Flask you’re sending JSON
    },
    body: JSON.stringify({
      presets: presets,   // data you want to send
    }),
  })
    .then((res) => res.json())              // parse JSON response
    .then((data) => {
      console.log("Response from backend:", data);
      // SUCCESS MSG
    })
    .catch((err) => console.error("Error:", err));

}

function getPresets() {

  

}

export default Settings;