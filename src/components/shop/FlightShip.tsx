import { useId } from "react"

export default function FlightShip({ engines = true, marked = false }: { engines?: boolean; marked?: boolean }) {
  const metal = useId()
  return (
    <>
      <defs>
        <linearGradient id={metal} x2=".3" y2="1">
          <stop stopColor="#f4f9fa" />
          <stop offset=".49" stopColor="#cad8e0" />
          <stop offset=".52" stopColor="#849aa9" />
          <stop offset="1" stopColor="#526a7e" />
        </linearGradient>
      </defs>
      {engines && (
        <g className="flight-thrust">
          <path
            d="M-20 -5Q-38 -8-55 0Q-39 7-20 5Z"
            fill="currentColor"
            opacity=".6"
          />
          <path d="M-20 -2Q-33 -4-43 0Q-34 4-20 2Z" fill="#edfcff" />
          <circle cx="-53" cy="-4" r="1.5" fill="currentColor" />
          <circle cx="-64" cy="4" r="1" fill="currentColor" />
        </g>
      )}
      <path
        d="M-16 -12-23-19-26-14-24 14-23 19-16 12 8 8 19 0 8-8Z"
        fill="#7e98aa"
        stroke="#263e51"
      />
      <path
        d="M-22-7Q-4-12 10-8Q20-6 30 0Q20 6 10 8Q-4 12-22 7L-27 3V-3Z"
        fill={`url(#${metal})`}
        stroke="#f1faff"
        strokeWidth=".7"
      />
      <path d="M-17-8 4-7M-17 8 4 7" stroke="#ff9f5d" strokeWidth="2" />
      <path
        d="M4-4Q12-5 19 0Q12 5 4 4Z"
        fill="#143b57"
        stroke="#8ce9ff"
        strokeWidth=".75"
      />
      <path
        d="M-18-4H-6L-3 0-6 4H-18Z"
        fill="#244056"
        stroke="#96d3e8"
        strokeWidth=".7"
      />
      <path d="M-14-2v4m4-4v4" stroke="#c1ecff" strokeWidth=".65" />
      {marked && <path d="M-14 5H5" stroke="#ff9f5d" strokeWidth="2" />}
    </>
  )
}
