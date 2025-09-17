import { useState } from 'react'
import logo from './assets/logo.PNG'
import './index.css'  // Make sure this imports Tailwind directives

import Settings from './Settings'

import {Mock_Sessions} from './mock_data/mock_sessions'
import {Mock_Bloom} from './mock_data/mock_bloom'

function Home() {

  const [isBloomed, setIsBloomed] = useState(false);

  const [levels, setLevels] = useState([]);

  // not all the props may needed to have been lifted up
	return (

		<>
			<div className="relative h-screen flex flex-col items-center justify-center bg-yellow-50"> 
	
			<img className='absolute top-0 left-0' src={logo} width="10%"></img> 

			<TextBox setIsBloomed={setIsBloomed} setLevels={setLevels}></TextBox> 
	
			{isBloomed ? <BloomLevels levels={levels}></BloomLevels> : <SessionBox></SessionBox>}

      <Settings></Settings>

			</div>
			
		</>

	)

}



export function TextBox({setIsBloomed, setLevels}) {

    const [isTyping, setIsTyping] = useState(false);
    const [text, setText] = useState("Type Question or Drop/Choose PDF");

  return (

    <form className='w-1/3 p-10 bg-orange-100'>


      <div className='w-full'>

        <textarea 
          className="w-full p-2 resize-none bg-orange-100"
          value={text}
          rows={3}
          onChange={(e) => {
            setIsTyping(e.target.value != "");
            setText(e.target.value);
          }
          }
          onFocus={(e) => {
            e.target.select();
          }}
        />

        {isTyping ? 
          <button className='border p-3 bg-yellow-50' onClick={(e) => {
            e.preventDefault();
            setText("Type Question or Drop/Choose PDF");
            setIsTyping(false);
            setIsBloomed(false);
            setLevels([])
          }}>Clear</button> 
          : 
          <button className='border p-3 bg-yellow-50'>Attach</button>
        }
        
        <button className='border p-3 float-right bg-yellow-50' type='button' onClick={(e) => { // specify type=button otherwise it triggers reload
          e.preventDefault();
          setIsBloomed(true);
          sendQuestion(text, setLevels)
        }
        }>Submit</button>


      </div>
    

    </form>

  )

}

export function BloomLevels({levels}) { // component uses 'export' in order to perform unit testing

  function BloomRect({label, conf}) {

    return (

        <div className='flex flex-row w-full'>

          <div className='w-1/2 text-center'>{label}</div>
          <div className='w-1/2 text-center'>{conf}</div>

        </div>

    )
  }

  return ( 

    <div className='w-2/3 m-5 flex flex-col items-center bg-orange-200'>

      <ul className='w-full'>

        {/* {Mock_Bloom.map(b => (

          <li key={b.label} className='p-2 m-2'>

            <BloomRect 
              label={b.label}
              conf={b.confidence_percentage}
            >
            </BloomRect>

          </li>

        ))} */}

        {levels.length === 0 ? (
          <p>Loading...</p>
        ) :
        (levels.map(b => (

          <li key={b.label} className='p-2 m-2'>

            <BloomRect 
              label={b.label}
              conf={b.confidence_percentage}
            >
            </BloomRect>

          </li>
        )

        ))}

      </ul>

    </div>

  )

}

function SessionBox() {

  const [sessions, setSessions] = useState(Mock_Sessions) // TO-DO: initialisation with backend

  function SessionRect({id, paper, num, avg, onClick}) {

    return (

        <button className='flex flex-row w-full' onClick={onClick}>

          <div className='truncate w-1/3'>{paper}</div>
          <div className='w-1/3'>{num}</div>
          <div className=''>{avg}</div>

        </button>

    )

  }

  return (

    <div className='w-2/3 m-5 flex flex-col items-center bg-orange-200'>

      <ul className='w-full'>

        {sessions.map(s => (
          <li key={s.id} className='border p-2 m-2'> 
          
            <SessionRect
              id={s.id} 
              paper={s.paper}
              num={s.numQuestions}
              avg={s.avgConf}  
              onClick={() => {print("hey")}} // replace with session load (use print for exporting)
            >
            </SessionRect> 
          </li>
        
        ))}

      </ul>

    </div>

  )

}


function sendQuestion(question, setLevels) {
  fetch("http://localhost:5001/api/single-analyze", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",   // tell Flask you’re sending JSON
    },
    body: JSON.stringify({
      question: question,   // data you want to send
    }),
  })
    .then((res) => res.json())              // parse JSON response
    .then((data) => {
      console.log("Response from backend:", data);
      setLevels(data);
    })
    .catch((err) => console.error("Error:", err));
}


function getSessionsPreview(setSessions) {

  fetch("http://localhost:5001/api/get_session_previews") 
    .then((res) => res.json())
    .then((data) => setSessions(data))
    .catch((err) => console.error("Error:", err));

}

export default Home