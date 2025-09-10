import { useState } from 'react'
import logo from './assets/logo.PNG'
import './index.css'  // Make sure this imports Tailwind directives

import {Mock_Sessions} from './mock_data/mock_sessions'
import {Mock_Bloom} from './mock_data/mock_bloom'

function Home() {

  const [isTyping, setIsTyping] = useState(false);
  const [isBloomed, setIsBloomed] = useState(false);

  const [text, setText] = useState("Type Question or Drop/Choose PDF");

  // not all the props may needed to have been lifted up
	return (

		<>
			<div className="relative h-screen flex flex-col items-center justify-center bg-yellow-50"> 
	
			<img className='absolute top-0 left-0' src={logo} width="10%"></img> 

			<TextBox text={text} setText={setText} isTyping={isTyping} setIsTyping={setIsTyping} setIsBloomed={setIsBloomed} isBloomed={isBloomed}></TextBox> 
	
			{isBloomed ? <BloomLevels></BloomLevels> : <SessionBox></SessionBox>}
	
	
			</div>
			
		</>

	)

}

function TextBox({text, setText, isTyping, setIsTyping, setIsBloomed, isBloomed}) {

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
          }}>Clear</button> 
          : 
          <button className='border p-3 bg-yellow-50'>Attach</button>
        }
        
        <button className='border p-3 float-right bg-yellow-50' type='button' onClick={(e) => { // specify type=button otherwise it triggers reload
          e.preventDefault;
          setIsBloomed(true);
        }
        }>Submit</button>


      </div>
    

    </form>

  )

}

function BloomLevels() {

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

        {Mock_Bloom.map(b => (

          <li key={b.label} className='p-2 m-2'>

            <BloomRect 
              label={b.label}
              conf={b.conf}
            >
            </BloomRect>

          </li>

        ))}

      </ul>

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

        {Mock_Sessions.map(s => (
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

export default Home
