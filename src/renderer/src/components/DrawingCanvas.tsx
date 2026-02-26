import { useRef, useEffect, useState, useCallback } from 'react'

interface DrawingCanvasProps {
  initialData?: string
  onChange: (dataUrl: string) => void
}

type Tool =
  | 'pen'
  | 'eraser'
  | 'text'
  | 'line'
  | 'curve'
  | 'rectangle'
  | 'polygon'
  | 'ellipse'
  | 'rounded-rectangle'

const COLORS = ['#000000', '#1a56db', '#dc2626', '#16a34a']
const SIZES = [2, 4, 6, 10]

const SHAPE_TOOLS: Tool[] = [
  'line',
  'curve',
  'rectangle',
  'polygon',
  'ellipse',
  'rounded-rectangle'
]

function isShapeTool(t: Tool): boolean {
  return SHAPE_TOOLS.includes(t)
}

export default function DrawingCanvas({
  initialData,
  onChange
}: DrawingCanvasProps): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const textInputRef = useRef<HTMLInputElement>(null)
  const isDrawing = useRef(false)
  const lastPoint = useRef<{ x: number; y: number } | null>(null)
  const startPoint = useRef<{ x: number; y: number } | null>(null)
  const previewSnapshot = useRef<ImageData | null>(null)
  const undoStack = useRef<string[]>([])

  const [color, setColor] = useState('#000000')
  const [size, setSize] = useState(2)
  const [tool, setTool] = useState<Tool>('pen')
  const [textInput, setTextInput] = useState<{ x: number; y: number; value: string } | null>(null)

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

  // Save pixel data for shape preview restoration
  const savePreviewSnapshot = useCallback((): void => {
    const ctx = getCtx()
    const canvas = canvasRef.current
    if (!ctx || !canvas) return
    previewSnapshot.current = ctx.getImageData(0, 0, canvas.width, canvas.height)
  }, [getCtx])

  const restorePreviewSnapshot = useCallback((): void => {
    const ctx = getCtx()
    if (!ctx || !previewSnapshot.current) return
    ctx.putImageData(previewSnapshot.current, 0, 0)
  }, [getCtx])

  // Draw a shape between two points
  const drawShape = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      start: { x: number; y: number },
      end: { x: number; y: number },
      currentTool: Tool
    ): void => {
      ctx.globalCompositeOperation = 'source-over'
      ctx.strokeStyle = color
      ctx.lineWidth = size
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.fillStyle = 'transparent'

      const x = Math.min(start.x, end.x)
      const y = Math.min(start.y, end.y)
      const w = Math.abs(end.x - start.x)
      const h = Math.abs(end.y - start.y)

      ctx.beginPath()

      switch (currentTool) {
        case 'line':
          ctx.moveTo(start.x, start.y)
          ctx.lineTo(end.x, end.y)
          ctx.stroke()
          break

        case 'curve': {
          // Quadratic curve with a control point offset perpendicular to line
          const midX = (start.x + end.x) / 2
          const midY = (start.y + end.y) / 2
          const dx = end.x - start.x
          const dy = end.y - start.y
          const dist = Math.sqrt(dx * dx + dy * dy)
          // Control point offset perpendicular, magnitude = 40% of distance
          const cpX = midX + (-dy / dist) * dist * 0.4
          const cpY = midY + (dx / dist) * dist * 0.4
          ctx.moveTo(start.x, start.y)
          ctx.quadraticCurveTo(cpX, cpY, end.x, end.y)
          ctx.stroke()
          break
        }

        case 'rectangle':
          ctx.rect(x, y, w, h)
          ctx.stroke()
          break

        case 'rounded-rectangle': {
          const radius = Math.min(12, w / 4, h / 4)
          ctx.moveTo(x + radius, y)
          ctx.lineTo(x + w - radius, y)
          ctx.arcTo(x + w, y, x + w, y + radius, radius)
          ctx.lineTo(x + w, y + h - radius)
          ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius)
          ctx.lineTo(x + radius, y + h)
          ctx.arcTo(x, y + h, x, y + h - radius, radius)
          ctx.lineTo(x, y + radius)
          ctx.arcTo(x, y, x + radius, y, radius)
          ctx.closePath()
          ctx.stroke()
          break
        }

        case 'ellipse': {
          const rx = w / 2
          const ry = h / 2
          const cx = x + rx
          const cy = y + ry
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
          ctx.stroke()
          break
        }

        case 'polygon': {
          // Regular pentagon
          const sides = 5
          const cx2 = (start.x + end.x) / 2
          const cy2 = (start.y + end.y) / 2
          const r = Math.sqrt(w * w + h * h) / 2
          for (let i = 0; i < sides; i++) {
            const angle = (Math.PI * 2 * i) / sides - Math.PI / 2
            const px = cx2 + r * Math.cos(angle)
            const py = cy2 + r * Math.sin(angle)
            if (i === 0) ctx.moveTo(px, py)
            else ctx.lineTo(px, py)
          }
          ctx.closePath()
          ctx.stroke()
          break
        }

        default:
          break
      }
    },
    [color, size]
  )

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
          ctx.globalCompositeOperation = 'source-over'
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
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0)
    }
    img.src = initialData
  }, [initialData, getCtx])

  const commitText = useCallback((): void => {
    setTextInput((current) => {
      if (!current || !current.value.trim()) return null
      saveSnapshot()
      const ctx = getCtx()
      if (ctx) {
        ctx.globalCompositeOperation = 'source-over'
        ctx.fillStyle = color
        ctx.font = `${Math.max(size * 4, 14)}px sans-serif`
        ctx.fillText(current.value, current.x, current.y)
        emitChange()
      }
      return null
    })
  }, [color, size, getCtx, saveSnapshot, emitChange])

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

    // Text tool: show inline input at click position
    if (tool === 'text') {
      // Commit any existing text input first
      if (textInput) commitText()
      const pos = getPointerPos(e)
      setTextInput({ x: pos.x, y: pos.y, value: '' })
      setTimeout(() => textInputRef.current?.focus(), 0)
      return
    }

    canvas.setPointerCapture(e.pointerId)
    isDrawing.current = true
    const pos = getPointerPos(e)
    lastPoint.current = pos

    if (isShapeTool(tool)) {
      startPoint.current = pos
      saveSnapshot()
      savePreviewSnapshot()
    } else {
      saveSnapshot()
    }
  }

  const handlePointerMove = (e: React.PointerEvent): void => {
    if (!isDrawing.current) return
    const ctx = getCtx()
    if (!ctx || !lastPoint.current) return

    const pos = getPointerPos(e)

    if (isShapeTool(tool) && startPoint.current) {
      // Restore canvas to pre-shape state, then draw preview
      restorePreviewSnapshot()
      drawShape(ctx, startPoint.current, pos, tool)
    } else {
      // Freehand pen / eraser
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

      // Reset composite operation so it doesn't bleed into other canvas operations
      ctx.globalCompositeOperation = 'source-over'

      lastPoint.current = pos
    }
  }

  const handlePointerUp = (): void => {
    if (isDrawing.current) {
      isDrawing.current = false
      lastPoint.current = null
      startPoint.current = null
      previewSnapshot.current = null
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

  const svgProps = { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', xmlns: 'http://www.w3.org/2000/svg' } as const

  const toolIcon = (t: Tool): React.ReactNode => {
    const s = { stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
    switch (t) {
      case 'pen':
        return (<svg {...svgProps}><path d="M2.5 13.5l1-4L11 2l2 2-7.5 7.5-4 1z" {...s} /><path d="M9.5 3.5l2 2" {...s} /></svg>)
      case 'eraser':
        return (<svg {...svgProps}><path d="M6 13.5h7M3.5 10.5l6-6 3 3-6 6-3.5.5.5-3.5z" {...s} /></svg>)
      case 'text':
        return (<svg {...svgProps}><path d="M3 3h10M8 3v10M5.5 3v1M10.5 3v1" {...s} strokeWidth={2} /></svg>)
      case 'line':
        return (<svg {...svgProps}><line x1="3" y1="13" x2="13" y2="3" {...s} /></svg>)
      case 'curve':
        return (<svg {...svgProps}><path d="M3 12 Q8 2 13 12" {...s} fill="none" /></svg>)
      case 'rectangle':
        return (<svg {...svgProps}><rect x="2.5" y="3.5" width="11" height="9" rx="0" {...s} /></svg>)
      case 'polygon':
        return (<svg {...svgProps}><path d="M8 2l5.5 4-2 5.5h-7L2.5 6z" {...s} /></svg>)
      case 'ellipse':
        return (<svg {...svgProps}><ellipse cx="8" cy="8" rx="5.5" ry="4" {...s} /></svg>)
      case 'rounded-rectangle':
        return (<svg {...svgProps}><rect x="2.5" y="3.5" width="11" height="9" rx="2.5" {...s} /></svg>)
      default:
        return null
    }
  }

  const toolTitle = (t: Tool): string => {
    switch (t) {
      case 'text': return 'Text'
      case 'line': return 'Line'
      case 'curve': return 'Curve'
      case 'rectangle': return 'Rectangle'
      case 'polygon': return 'Polygon'
      case 'ellipse': return 'Ellipse'
      case 'rounded-rectangle': return 'Rounded Rectangle'
      case 'pen': return 'Pen'
      case 'eraser': return 'Eraser'
      default: return t
    }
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
            {toolIcon('pen')}
          </button>
          <button
            className={`tool-btn ${tool === 'eraser' ? 'active' : ''}`}
            onClick={() => setTool('eraser')}
            title="Eraser"
          >
            {toolIcon('eraser')}
          </button>
        </div>

        <div className="toolbar-group">
          <button
            className={`tool-btn ${tool === 'text' ? 'active' : ''}`}
            onClick={() => setTool('text')}
            title="Text"
          >
            {toolIcon('text')}
          </button>
          {SHAPE_TOOLS.map((t) => (
            <button
              key={t}
              className={`tool-btn ${tool === t ? 'active' : ''}`}
              onClick={() => setTool(t)}
              title={toolTitle(t)}
            >
              {toolIcon(t)}
            </button>
          ))}
        </div>

        <div className="toolbar-group">
          {COLORS.map((c) => (
            <button
              key={c}
              className={`color-btn ${color === c && tool !== 'eraser' ? 'active' : ''}`}
              style={{ backgroundColor: c }}
              onClick={() => {
                setColor(c)
                if (tool === 'eraser') setTool('pen')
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
            <svg {...svgProps}><path d="M3 7l4-4M3 7h7a4 4 0 0 1 0 8H8" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
          </button>
          <button className="tool-btn" onClick={handleClear} title="Clear All">
            <svg {...svgProps}><line x1="4" y1="4" x2="12" y2="12" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" /><line x1="12" y1="4" x2="4" y2="12" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" /></svg>
          </button>
        </div>
      </div>

      <div className="canvas-container" ref={containerRef} style={{ position: 'relative' }}>
        <canvas
          ref={canvasRef}
          className="drawing-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          style={{
            touchAction: 'none',
            cursor:
              tool === 'eraser'
                ? 'cell'
                : tool === 'text'
                  ? 'text'
                  : isShapeTool(tool)
                    ? 'crosshair'
                    : 'crosshair'
          }}
        />
        {textInput && (
          <input
            ref={textInputRef}
            type="text"
            value={textInput.value}
            onChange={(e) => setTextInput((prev) => prev ? { ...prev, value: e.target.value } : null)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitText()
              if (e.key === 'Escape') setTextInput(null)
            }}
            onBlur={() => commitText()}
            style={{
              position: 'absolute',
              left: textInput.x,
              top: textInput.y - Math.max(size * 4, 14),
              fontSize: Math.max(size * 4, 14),
              fontFamily: 'sans-serif',
              color: color,
              background: 'rgba(255,255,255,0.85)',
              border: '1px dashed #999',
              borderRadius: 2,
              outline: 'none',
              padding: '1px 4px',
              minWidth: 60,
              zIndex: 10
            }}
          />
        )}
      </div>
    </div>
  )
}
