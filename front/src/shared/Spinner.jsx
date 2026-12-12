import './Spinner.css'

// 불러오는 중 표시. light: 주색 버튼 위처럼 어두운 배경
export default function Spinner({ size = 32, light = false }) {
  return <span className={`spinner${light ? ' spinner--light' : ''}`} style={{ '--spinner-size': `${size}px` }} aria-hidden="true" />
}
