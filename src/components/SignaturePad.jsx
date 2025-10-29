import React, { useRef, useEffect } from 'react'
import SignatureCanvas from 'react-signature-canvas'

export default function SignaturePad({ value, onChange, width=600, height=200 }){
  const ref = useRef()

  useEffect(()=>{
    if(value && ref.current){
      try{ ref.current.fromDataURL(value) }catch(e){}
    }
  }, [value])

  const clear = ()=>{ ref.current?.clear(); onChange?.(null) }
  const save = ()=>{
    if(ref.current?.isEmpty()){ onChange?.(null) }
    else{ onChange?.(ref.current?.toDataURL('image/png')) }
  }

  return (
    <div>
      <SignatureCanvas
        ref={ref}
        penColor="#22c55e"
        backgroundColor="#0b1220"
        canvasProps={{ width, height, className: 'signature-pad' }}
        onEnd={save}
      />
      <div className="toolbar" style={{marginTop:8}}>
        <button className="btn btn-warning" type="button" onClick={clear}>Limpiar</button>
        <button className="btn btn-success" type="button" onClick={save}>Guardar firma</button>
      </div>
    </div>
  )
}