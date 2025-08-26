import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './index.css'  // Make sure this imports Tailwind directives

function App() {

  return (
    <>
      <div className="h-screen flex flex-col items-center justify-center bg-yellow-50"> 

        <TextBox></TextBox>
        <BloomLevels></BloomLevels>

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
            if (e.target.value != "") { setIsTyping(true); }
            else { setIsTyping(false); }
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

function Sessions() {

  return (

    <div className='w-2/3 bg-orange-200'>

      <button></button>

    </div>

  )

}

export default App
