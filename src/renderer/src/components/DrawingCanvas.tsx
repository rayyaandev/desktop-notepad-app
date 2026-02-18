import { useRef, useEffect, useState, useCallback } from 'react'

interface DrawingCanvasProps {
  initialData?: string
  onChange: (dataUrl: string) => void
}

type Tool = 'pen' | 'eraser'

const COLORS = ['#000000', '#1a56db', '#dc2626', '#16a34a']
const SIZES = [2, 4, 6, 10]

export default function DrawingCanvas({
  initialData,
  onChange
}: DrawingCanvasProps): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const isDrawing = useRef(false)
  const lastPoint = useRef<{ x: number; y: number } | null>(null)
  const undoStack = useRef<string[]>([])

  const [color, setColor] = useState('#000000')
  const [size, setSize] = useState(2)
  const [tool, setTool] = useState<Tool>('pen')

  const getCtx = useCallback((): CanvasRenderingContext2D | null => {
    return canvasRef.current?.getContext('2d') ?? null
  }, [])

  const saveSnapshot = useCallback((): void => {
    const canvas = canvasRef.current
    if (!canvas) return
    const snapshot = canvas.toDataURL('image/png')
    undoStack.current.push(snapshot)
    if (undoStack.current.length > 30) undoStack.current.shift()
  }, [])

  const emitChange = useCallback((): void => {
    const canvas = canvasRef.current
    if (!canvas) return
    onChange(canvas.toDataURL('image/png'))
  }, [onChange])

  // Resize canvas to fill container
  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const resizeCanvas = (): void => {
      const tempData = canvas.toDataURL()
      const rect = container.getBoundingClientRect()
      canvas.width = rect.width
      canvas.height = rect.height

      // Restore content after resize
      const img = new Image()
      img.onload = (): void => {
        const ctx = getCtx()
        if (ctx) {
          ctx.drawImage(img, 0, 0)
        }
      }
      img.src = tempData
    }

    resizeCanvas()
    const observer = new ResizeObserver(resizeCanvas)
    observer.observe(container)
    return () => observer.disconnect()
  }, [getCtx])

  // Load initial data
  useEffect(() => {
    if (!initialData) return
    const canvas = canvasRef.current
    const ctx = getCtx()
    if (!canvas || !ctx) return

    const img = new Image()
    img.onload = (): void => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0)
    }
    img.src = initialData
  }, [initialData, getCtx])

  const getPointerPos = (e: React.PointerEvent): { x: number; y: number } => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    }
  }

  const handlePointerDown = (e: React.PointerEvent): void => {
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return

    canvas.setPointerCapture(e.pointerId)
    isDrawing.current = true
    lastPoint.current = getPointerPos(e)
    saveSnapshot()
  }

  const handlePointerMove = (e: React.PointerEvent): void => {
    if (!isDrawing.current) return
    const ctx = getCtx()
    if (!ctx || !lastPoint.current) return

    const pos = getPointerPos(e)
    const pressure = e.pressure > 0 ? e.pressure : 0.5

    ctx.beginPath()
    ctx.moveTo(lastPoint.current.x, lastPoint.current.y)
    ctx.lineTo(pos.x, pos.y)

    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.strokeStyle = 'rgba(0,0,0,1)'
      ctx.lineWidth = size * 4
    } else {
      ctx.globalCompositeOperation = 'source-over'
      ctx.strokeStyle = color
      ctx.lineWidth = size * pressure * 2
    }

    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.stroke()

    lastPoint.current = pos
  }

  const handlePointerUp = (): void => {
    if (isDrawing.current) {
      isDrawing.current = false
      lastPoint.current = null
      emitChange()
    }
  }

  const handleUndo = (): void => {
    const ctx = getCtx()
    const canvas = canvasRef.current
    if (!ctx || !canvas || undoStack.current.length === 0) return

    const snapshot = undoStack.current.pop()!
    const img = new Image()
    img.onload = (): void => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.globalCompositeOperation = 'source-over'
      ctx.drawImage(img, 0, 0)
      emitChange()
    }
    img.src = snapshot
  }

  const handleClear = (): void => {
    const ctx = getCtx()
    const canvas = canvasRef.current
    if (!ctx || !canvas) return

    saveSnapshot()
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.globalCompositeOperation = 'source-over'
    emitChange()
  }

  return (
    <div className="drawing-canvas-wrapper">
      <div className="canvas-toolbar">
        <div className="toolbar-group">
          <button
            className={`tool-btn ${tool === 'pen' ? 'active' : ''}`}
            onClick={() => setTool('pen')}
            title="Pen"
          >
            Pen
          </button>
          <button
            className={`tool-btn ${tool === 'eraser' ? 'active' : ''}`}
            onClick={() => setTool('eraser')}
            title="Eraser"
          >
            Eraser
          </button>
        </div>

        <div className="toolbar-group">
          {COLORS.map((c) => (
            <button
              key={c}
              className={`color-btn ${color === c && tool === 'pen' ? 'active' : ''}`}
              style={{ backgroundColor: c }}
              onClick={() => {
                setColor(c)
                setTool('pen')
              }}
              title={c}
            />
          ))}
        </div>

        <div className="toolbar-group">
          {SIZES.map((s) => (
            <button
              key={s}
              className={`size-btn ${size === s ? 'active' : ''}`}
              onClick={() => setSize(s)}
              title={`Size ${s}`}
            >
              <span className="size-dot" style={{ width: s * 2, height: s * 2 }} />
            </button>
          ))}
        </div>

        <div className="toolbar-group">
          <button className="tool-btn" onClick={handleUndo} title="Undo">
            Undo
          </button>
          <button className="tool-btn" onClick={handleClear} title="Clear All">
            Clear
          </button>
        </div>
      </div>

      <div className="canvas-container" ref={containerRef}>
        <canvas
          ref={canvasRef}
          className="drawing-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          style={{ touchAction: 'none', cursor: tool === 'eraser' ? 'cell' : 'crosshair' }}
        />
      </div>
    </div>
  )
}
