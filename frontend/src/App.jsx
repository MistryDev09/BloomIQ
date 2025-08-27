import { useState } from 'react'
import logo from './assets/logo.PNG'
import './index.css'  // Make sure this imports Tailwind directives

import {Sessions} from './mock_data/mock_sessions'

function App() {

  return (
    <>
      <div className="relative h-screen flex flex-col items-center justify-center bg-yellow-50"> 

        <img className='absolute top-0 left-0' src={logo} width="10%"></img>

        <TextBox></TextBox>

        <SessionBox></SessionBox>


      </div>
      
    </>
  )
}

function TextBox() {

  const [isTyping, setIsTyping] = useState(false);
  const [isBloomed, setIsBloomed] = useState(false);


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
            setText("");
            setIsTyping(false);
          }}>Clear</button> 
          : 
          <button className='border p-3 bg-yellow-50'>Attach</button>
        }
        
        <button className='border p-3 float-right bg-yellow-50'>Submit</button>


      </div>
    

    </form>

  )

}

function BloomLevels() {

  return ( 
    <div className='w-2/3 bg-orange-200'>

      <button></button>
      

    </div>

  )

}

function SessionBox() {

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

        {Sessions.map(s => (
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

export default App
