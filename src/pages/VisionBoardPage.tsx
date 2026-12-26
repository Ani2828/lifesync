import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Grid2x2,
  ImagePlus,
  Images,
  Layers,
  LayoutTemplate,
  Lock,
  Minus,
  Palette,
  Plus,
  Redo2,
  RotateCw,
  Save,
  Shapes,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
  X,
} from 'lucide-react'
import { readSaved, saveLocal } from '../utils/storage'
import { compressImageFile, getImageUrlIssue, isValidHttpUrl } from '../utils/imageUtils'
import { hasSyncConsent, readSession } from '../lib/supabase'
import type { VisionCard } from '../types'
import type { PinterestInspiration } from './PinterestHubPage'
import { VisionStickerSvg } from '../components/vision/VisionStickers'
import { exportBoardAsPng } from '../components/vision/visionExport'
import {
  BOARD_SIZE_PRESETS,
  BOARD_TEMPLATES,
  COLOR_SWATCHES,
  FONT_FAMILY_CSS,
  GRADIENT_BACKGROUNDS,
  PATTERN_OPTIONS,
  SOLID_BACKGROUNDS,
  STICKER_CATALOG,
  getBackgroundStyle,
  loadVisionStudioDoc,
  makeElementId,
  type VisionBackground,
  type VisionBoard,
  type VisionElement,
  type VisionFontFamily,
  type VisionImageFrame,
  type VisionPattern,
  type VisionShapeKind,
  type VisionStudioDoc,
} from '../components/vision/visionTypes'

type ToolTab = 'stickers' | 'text' | 'photos' | 'shapes' | 'background' | 'templates' | 'layers'

type DragState =
  | { mode: 'move'; id: string; startX: number; startY: number; origX: number; origY: number }
  | { mode: 'resize'; id: string; handle: 'nw' | 'ne' | 'sw' | 'se'; startX: number; startY: number; origX: number; origY: number; origW: number; origH: number }
  | { mode: 'rotate'; id: string; cx: number; cy: number; startAngle: number; origRot: number }

const STARTER_CARDS: VisionCard[] = [
  { id: 1, title: 'A slower morning', area: 'Wellbeing', note: 'Begin the day with sunlight, a warm drink, and a little quiet.', symbol: 'sun' },
  { id: 2, title: 'Make something meaningful', area: 'Creative life', note: 'Keep learning, stay curious, and make work I’m proud of.', symbol: 'target' },
  { id: 3, title: 'See more of the world', area: 'Adventure', note: 'Collect small adventures and memories with my favorite people.', symbol: 'compass' },
]

const RAIL_ITEMS: { id: ToolTab; label: string; icon: typeof Sparkles }[] = [
  { id: 'stickers', label: 'Stickers', icon: Sparkles },
  { id: 'text', label: 'Text', icon: Type },
  { id: 'photos', label: 'Photos', icon: ImagePlus },
  { id: 'shapes', label: 'Shapes', icon: Shapes },
  { id: 'background', label: 'Backdrop', icon: Palette },
  { id: 'templates', label: 'Templates', icon: LayoutTemplate },
  { id: 'layers', label: 'Layers', icon: Layers },
]

const IMAGE_FRAMES: { id: VisionImageFrame; label: string }[] = [
  { id: 'plain', label: 'Plain' },
  { id: 'rounded', label: 'Soft' },
  { id: 'polaroid', label: 'Polaroid' },
  { id: 'taped', label: 'Taped' },
  { id: 'circle', label: 'Circle' },
  { id: 'arch', label: 'Arch' },
]

const SHAPE_PRESETS: { kind: VisionShapeKind; label: string; w: number; h: number; bg: string; radius?: number }[] = [
  { kind: 'rect', label: 'Soft Card', w: 240, h: 160, bg: '#f5e9e7', radius: 18 },
  { kind: 'pill', label: 'Pill Badge', w: 190, h: 58, bg: '#b8292f', radius: 99 },
  { kind: 'circle', label: 'Circle', w: 140, h: 140, bg: '#f7eccb' },
  { kind: 'arch', label: 'Arch Frame', w: 160, h: 210, bg: '#e1e8d9' },
  { kind: 'diamond', label: 'Diamond', w: 130, h: 130, bg: '#d9a416' },
  { kind: 'line', label: 'Divider Line', w: 280, h: 5, bg: '#1a1817', radius: 99 },
]

export default function VisionBoardPage() {
  const [doc, setDoc] = useState<VisionStudioDoc>(() =>
    loadVisionStudioDoc(readSaved<unknown>('lifesync-vision-board', null), STARTER_CARDS),
  )
  const [history, setHistory] = useState<VisionStudioDoc[]>([])
  const [future, setFuture] = useState<VisionStudioDoc[]>([])
  const [activeTab, setActiveTab] = useState<ToolTab>('stickers')
  const [panelOpen, setPanelOpen] = useState(true)
  const [inspectorOpen, setInspectorOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1440 : false,
  )
  const [stickerCat, setStickerCat] = useState<'all' | 'icons' | 'tapes' | 'badges'>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [zoomMode, setZoomMode] = useState<'fit' | number>('fit')
  const [fitScale, setFitScale] = useState(0.72)
  const [showGrid, setShowGrid] = useState(false)
  const [snapGrid, setSnapGrid] = useState(true)
  const [saveState, setSaveState] = useState<'saved' | 'full'>('saved')
  const [lastSavedAt, setLastSavedAt] = useState<number>(() => Date.now())
  const [justSaved, setJustSaved] = useState(false)
  const [toast, setToast] = useState('')
  const [exporting, setExporting] = useState(false)
  const [photoUrl, setPhotoUrl] = useState('')
  const [bgImageUrl, setBgImageUrl] = useState('')
  const [brokenEls, setBrokenEls] = useState<Record<string, boolean>>({})
  const [dropActive, setDropActive] = useState(false)

  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<DragState | null>(null)
  const preDragDocRef = useRef<VisionStudioDoc | null>(null)
  const photoInputRef = useRef<HTMLInputElement>(null)
  const bgInputRef = useRef<HTMLInputElement>(null)
  const toastTimerRef = useRef<number | null>(null)
  const savedFlashRef = useRef<number | null>(null)

  const savedPins = useMemo<PinterestInspiration[]>(
    () => readSaved('lifesync-pinterest-inspirations', []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeTab],
  )

  const board = useMemo(
    () => doc.boards.find(item => item.id === doc.activeBoardId) ?? doc.boards[0],
    [doc],
  )

  const selectedEl = useMemo(
    () => board.elements.find(el => el.id === selectedId) ?? null,
    [board, selectedId],
  )

  const scale = zoomMode === 'fit' ? fitScale : zoomMode

  const showToast = useCallback((text: string) => {
    setToast(text)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2800)
  }, [])

  // Persist to lifesync-vision-board (preserves existing key for Supabase sync!)
  useEffect(() => {
    const ok = saveLocal('lifesync-vision-board', doc)
    queueMicrotask(() => {
      setSaveState(ok ? 'saved' : 'full')
      if (ok) setLastSavedAt(Date.now())
    })
  }, [doc])

  const handleManualSave = useCallback(() => {
    const now = Date.now()
    const nextDoc: VisionStudioDoc = {
      ...doc,
      boards: doc.boards.map(item =>
        item.id === doc.activeBoardId ? { ...item, updatedAt: now } : item,
      ),
    }
    const ok = saveLocal('lifesync-vision-board', nextDoc)
    if (!ok) {
      setSaveState('full')
      showToast('Storage is full — remove or shrink an older photo before saving.')
      return
    }
    setDoc(nextDoc)
    setSaveState('saved')
    setLastSavedAt(now)
    setJustSaved(true)
    if (savedFlashRef.current) window.clearTimeout(savedFlashRef.current)
    savedFlashRef.current = window.setTimeout(() => setJustSaved(false), 2000)

    const session = readSession()
    if (session && hasSyncConsent(session.user.id)) {
      showToast('Vision Board saved & syncing to your account!')
    } else if (session) {
      showToast('Saved on this device — enable cloud sync in Account to back up.')
    } else {
      showToast('Vision Board saved on this device!')
    }
  }, [doc, showToast])

  // Compute responsive fit scale inside the stage
  useEffect(() => {
    const node = stageRef.current
    if (!node) return
    const update = () => {
      const availW = Math.max(240, node.clientWidth - 40)
      const availH = Math.max(220, node.clientHeight - 40)
      const next = Math.min(1, availW / board.width, availH / board.height)
      setFitScale(Number(next.toFixed(3)))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [board.width, board.height, panelOpen, inspectorOpen])

  const commitDoc = useCallback((updater: (prev: VisionStudioDoc) => VisionStudioDoc, recordUndo = true) => {
    setDoc(prev => {
      if (recordUndo) {
        setHistory(h => [...h.slice(-24), prev])
        setFuture([])
      }
      return updater(prev)
    })
  }, [])

  const updateActiveBoard = useCallback(
    (updater: (prev: VisionBoard) => VisionBoard, recordUndo = true) => {
      commitDoc(prev => ({
        ...prev,
        boards: prev.boards.map(item =>
          item.id === prev.activeBoardId
            ? { ...updater(item), updatedAt: Date.now() }
            : item,
        ),
      }), recordUndo)
    },
    [commitDoc],
  )

  const updateElement = useCallback(
    (id: string, patch: Partial<VisionElement>, recordUndo = true) => {
      updateActiveBoard(
        b => ({
          ...b,
          elements: b.elements.map(el => (el.id === id ? { ...el, ...patch } : el)),
        }),
        recordUndo,
      )
    },
    [updateActiveBoard],
  )

  const addElement = useCallback(
    (el: VisionElement) => {
      updateActiveBoard(b => ({ ...b, elements: [...b.elements, el] }))
      setSelectedId(el.id)
      setInspectorOpen(true)
    },
    [updateActiveBoard],
  )

  const undo = useCallback(() => {
    setHistory(prev => {
      if (!prev.length) return prev
      const previous = prev[prev.length - 1]
      setFuture(f => [doc, ...f.slice(0, 24)])
      setDoc(previous)
      return prev.slice(0, -1)
    })
  }, [doc])

  const redo = useCallback(() => {
    setFuture(prev => {
      if (!prev.length) return prev
      const next = prev[0]
      setHistory(h => [...h.slice(-24), doc])
      setDoc(next)
      return prev.slice(1)
    })
  }, [doc])

  const deleteElement = useCallback(
    (id: string) => {
      updateActiveBoard(b => ({ ...b, elements: b.elements.filter(el => el.id !== id) }))
      if (selectedId === id) setSelectedId(null)
      if (editingId === id) setEditingId(null)
    },
    [editingId, selectedId, updateActiveBoard],
  )

  const duplicateElement = useCallback(
    (id: string) => {
      const target = board.elements.find(el => el.id === id)
      if (!target) return
      const copy: VisionElement = {
        ...target,
        id: makeElementId(target.kind),
        x: Math.min(board.width - 40, target.x + 26),
        y: Math.min(board.height - 40, target.y + 26),
        locked: false,
      }
      addElement(copy)
      showToast('Element duplicated')
    },
    [addElement, board.elements, board.height, board.width, showToast],
  )

  const moveLayer = useCallback(
    (id: string, direction: 'up' | 'down') => {
      updateActiveBoard(b => {
        const idx = b.elements.findIndex(el => el.id === id)
        if (idx === -1) return b
        const nextIdx = direction === 'up' ? idx + 1 : idx - 1
        if (nextIdx < 0 || nextIdx >= b.elements.length) return b
        const arr = [...b.elements]
        const [item] = arr.splice(idx, 1)
        arr.splice(nextIdx, 0, item)
        return { ...b, elements: arr }
      })
    },
    [updateActiveBoard],
  )

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        handleManualSave()
        return
      }
      if (event.key === 'Escape') {
        setEditingId(null)
        setSelectedId(null)
        return
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !isTyping) {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
        return
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y' && !isTyping) {
        event.preventDefault()
        redo()
        return
      }
      if (isTyping || !selectedEl || selectedEl.locked) return
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault()
        deleteElement(selectedEl.id)
      } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
        event.preventDefault()
        const step = event.shiftKey ? 10 : 2
        const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0
        const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0
        updateElement(selectedEl.id, { x: selectedEl.x + dx, y: selectedEl.y + dy })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [deleteElement, handleManualSave, redo, selectedEl, undo, updateElement])

  // Pointer drag / resize / rotate handlers
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const drag = dragRef.current
      if (!drag) return
      const snap = (val: number) => (snapGrid ? Math.round(val / 8) * 8 : Math.round(val))

      if (drag.mode === 'move') {
        const dx = (event.clientX - drag.startX) / scale
        const dy = (event.clientY - drag.startY) / scale
        updateElement(drag.id, { x: snap(drag.origX + dx), y: snap(drag.origY + dy) }, false)
      } else if (drag.mode === 'resize') {
        const dx = (event.clientX - drag.startX) / scale
        const dy = (event.clientY - drag.startY) / scale
        let x = drag.origX
        let y = drag.origY
        let w = drag.origW
        let h = drag.origH
        if (drag.handle.includes('e')) w = Math.max(36, drag.origW + dx)
        if (drag.handle.includes('s')) h = Math.max(12, drag.origH + dy)
        if (drag.handle.includes('w')) {
          const nw = Math.max(36, drag.origW - dx)
          x = drag.origX + (drag.origW - nw)
          w = nw
        }
        if (drag.handle.includes('n')) {
          const nh = Math.max(12, drag.origH - dy)
          y = drag.origY + (drag.origH - nh)
          h = nh
        }
        updateElement(drag.id, { x: Math.round(x), y: Math.round(y), width: Math.round(w), height: Math.round(h) }, false)
      } else if (drag.mode === 'rotate') {
        const angle = (Math.atan2(event.clientY - drag.cy, event.clientX - drag.cx) * 180) / Math.PI
        let rot = drag.origRot + (angle - drag.startAngle)
        if (event.shiftKey) rot = Math.round(rot / 15) * 15
        updateElement(drag.id, { rotation: Math.round(rot) }, false)
      }
    }

    const onUp = () => {
      if (dragRef.current && preDragDocRef.current) {
        const snapshot = preDragDocRef.current
        setHistory(h => [...h.slice(-24), snapshot])
        setFuture([])
      }
      dragRef.current = null
      preDragDocRef.current = null
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [scale, snapGrid, updateElement])

  function startMove(event: React.PointerEvent, el: VisionElement) {
    if (editingId === el.id || el.locked) return
    event.stopPropagation()
    setSelectedId(el.id)
    setInspectorOpen(true)
    preDragDocRef.current = doc
    dragRef.current = {
      mode: 'move',
      id: el.id,
      startX: event.clientX,
      startY: event.clientY,
      origX: el.x,
      origY: el.y,
    }
  }

  function startResize(event: React.PointerEvent, el: VisionElement, handle: 'nw' | 'ne' | 'sw' | 'se') {
    event.stopPropagation()
    if (el.locked) return
    preDragDocRef.current = doc
    dragRef.current = {
      mode: 'resize',
      id: el.id,
      handle,
      startX: event.clientX,
      startY: event.clientY,
      origX: el.x,
      origY: el.y,
      origW: el.width,
      origH: el.height,
    }
  }

  function startRotate(event: React.PointerEvent, el: VisionElement) {
    event.stopPropagation()
    if (el.locked || !canvasRef.current) return
    const rect = canvasRef.current.getBoundingClientRect()
    const cx = rect.left + (el.x + el.width / 2) * scale
    const cy = rect.top + (el.y + el.height / 2) * scale
    const startAngle = (Math.atan2(event.clientY - cy, event.clientX - cx) * 180) / Math.PI
    preDragDocRef.current = doc
    dragRef.current = {
      mode: 'rotate',
      id: el.id,
      cx,
      cy,
      startAngle,
      origRot: el.rotation || 0,
    }
  }

  function centerPos(w: number, h: number) {
    const jitter = (Math.random() - 0.5) * 44
    return {
      x: Math.round(board.width / 2 - w / 2 + jitter),
      y: Math.round(board.height / 2 - h / 2 + jitter),
    }
  }

  function addSticker(stickerId: string) {
    const meta = STICKER_CATALOG.find(item => item.id === stickerId)
    if (!meta) return
    const pos = centerPos(meta.defaultWidth, meta.defaultHeight)
    addElement({
      id: makeElementId('stk'),
      kind: 'sticker',
      label: meta.label,
      stickerId: meta.id,
      ...pos,
      width: meta.defaultWidth,
      height: meta.defaultHeight,
      rotation: meta.category === 'tapes' ? -4 : 0,
      opacity: 1,
      color: meta.defaultColor,
      accentColor: meta.defaultAccent,
    })
  }

  function addTextPreset(preset: 'heading' | 'subheading' | 'body' | 'quote' | 'note' | 'card' | 'date') {
    if (preset === 'heading') {
      const pos = centerPos(480, 78)
      addElement({
        id: makeElementId('txt'),
        kind: 'text',
        label: 'Heading',
        ...pos,
        width: 480,
        height: 78,
        rotation: 0,
        opacity: 1,
        text: 'Dream boldly',
        fontFamily: 'serif',
        fontSize: 54,
        fontWeight: 600,
        align: 'center',
        color: '#1a1817',
      })
    } else if (preset === 'subheading') {
      const pos = centerPos(380, 48)
      addElement({
        id: makeElementId('txt'),
        kind: 'text',
        label: 'Subheading',
        ...pos,
        width: 380,
        height: 48,
        rotation: 0,
        opacity: 1,
        text: 'My next chapter starts here',
        fontFamily: 'sans',
        fontSize: 22,
        fontWeight: 600,
        align: 'center',
        color: '#332f2c',
      })
    } else if (preset === 'body') {
      const pos = centerPos(320, 86)
      addElement({
        id: makeElementId('txt'),
        kind: 'text',
        label: 'Body Text',
        ...pos,
        width: 320,
        height: 86,
        rotation: 0,
        opacity: 1,
        text: 'Double-click to write your intention, affirmation, or reminder.',
        fontFamily: 'sans',
        fontSize: 16,
        fontWeight: 400,
        align: 'left',
        color: '#46352b',
      })
    } else if (preset === 'quote') {
      const pos = centerPos(420, 92)
      addElement({
        id: makeElementId('txt'),
        kind: 'text',
        label: 'Quote',
        ...pos,
        width: 420,
        height: 92,
        rotation: 0,
        opacity: 1,
        text: '“Small steady days build extraordinary years.”',
        fontFamily: 'serif',
        fontSize: 28,
        italic: true,
        align: 'center',
        color: '#b8292f',
      })
    } else if (preset === 'date') {
      const pos = centerPos(190, 44)
      addElement({
        id: makeElementId('txt'),
        kind: 'text',
        label: 'Label Pill',
        ...pos,
        width: 190,
        height: 44,
        rotation: 0,
        opacity: 1,
        text: 'GOAL · 2026',
        fontFamily: 'mono',
        fontSize: 14,
        fontWeight: 700,
        uppercase: true,
        align: 'center',
        color: '#fffdfa',
        bgColor: '#b8292f',
        radius: 99,
      })
    } else if (preset === 'note') {
      const pos = centerPos(246, 200)
      addElement({
        id: makeElementId('note'),
        kind: 'note',
        label: 'Sticky Note',
        ...pos,
        width: 246,
        height: 200,
        rotation: -2,
        opacity: 1,
        kicker: 'NOTE',
        text: 'Write a little reminder or affirmation here.',
        fontFamily: 'sans',
        fontSize: 16,
        color: '#2b1f18',
        bgColor: '#f7eccb',
        accentColor: '#8c6405',
        radius: 6,
        shadow: true,
      })
    } else {
      const pos = centerPos(288, 196)
      addElement({
        id: makeElementId('card'),
        kind: 'card',
        label: 'Vision Card',
        ...pos,
        width: 288,
        height: 196,
        rotation: 0,
        opacity: 1,
        kicker: 'LIFE AREA',
        text: 'A goal worth showing up for',
        subtext: 'Double-click to edit the title or note.',
        fontFamily: 'serif',
        fontSize: 24,
        fontWeight: 600,
        color: '#1a1817',
        bgColor: '#fffdfa',
        accentColor: '#b8292f',
        borderColor: '#e4ddd2',
        borderWidth: 1,
        radius: 16,
        shadow: true,
      })
    }
  }

  function addShape(preset: (typeof SHAPE_PRESETS)[number]) {
    const pos = centerPos(preset.w, preset.h)
    addElement({
      id: makeElementId('shape'),
      kind: 'shape',
      label: preset.label,
      shapeKind: preset.kind,
      ...pos,
      width: preset.w,
      height: preset.h,
      rotation: 0,
      opacity: preset.kind === 'rect' ? 0.85 : 1,
      bgColor: preset.bg,
      radius: preset.radius ?? 14,
    })
  }

  async function addPhotoFile(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file (JPG, PNG, or WebP).')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('Choose an image under 10 MB.')
      return
    }
    try {
      const dataUrl = await compressImageFile(file, 760, 0.8, true)
      const w = 240
      const h = 280
      const pos = centerPos(w, h)
      addElement({
        id: makeElementId('img'),
        kind: 'image',
        label: file.name.replace(/\.[^.]+$/, '').slice(0, 32) || 'Photo',
        src: dataUrl,
        frame: 'polaroid',
        caption: file.name.replace(/\.[^.]+$/, '').slice(0, 28),
        ...pos,
        width: w,
        height: h,
        rotation: (Math.random() - 0.5) * 6,
        opacity: 1,
        shadow: true,
        fit: 'cover',
      })
      showToast('Photo added to canvas!')
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not add that image.')
    }
  }

  function addPhotoUrl(url: string, label = 'Pinned Photo', frame: VisionImageFrame = 'polaroid') {
    const clean = url.trim()
    const issue = getImageUrlIssue(clean)
    if (issue) {
      showToast(issue)
      return
    }
    const w = 240
    const h = 264
    const pos = centerPos(w, h)
    addElement({
      id: makeElementId('img'),
      kind: 'image',
      label: label.slice(0, 32),
      src: clean,
      frame,
      caption: label.slice(0, 28),
      ...pos,
      width: w,
      height: h,
      rotation: (Math.random() - 0.5) * 5,
      opacity: 1,
      shadow: true,
      fit: 'cover',
    })
    setPhotoUrl('')
    showToast('Photo added to canvas!')
  }

  async function setBackgroundFile(file?: File) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('Please choose an image file.')
      return
    }
    try {
      const dataUrl = await compressImageFile(file, 1280, 0.78)
      updateActiveBoard(b => ({
        ...b,
        background: { ...b.background, type: 'image', imageUrl: dataUrl, overlay: b.background.overlay ?? 0.2 },
      }))
      showToast('Background image updated!')
    } catch {
      showToast('Could not load background image.')
    }
  }

  function applyBackgroundPatch(patch: Partial<VisionBackground>) {
    updateActiveBoard(b => ({ ...b, background: { ...b.background, ...patch } }))
  }

  function createNewBoard() {
    const nextNum = doc.boards.length + 1
    const newBoard: VisionBoard = {
      id: makeElementId('board'),
      name: `Vision Board ${nextNum}`,
      width: board.width,
      height: board.height,
      background: { type: 'solid', color: '#f8f3ea', pattern: 'dots', patternColor: 'rgba(60,44,34,0.12)' },
      elements: [],
      updatedAt: Date.now(),
    }
    commitDoc(prev => ({
      ...prev,
      activeBoardId: newBoard.id,
      boards: [...prev.boards, newBoard],
    }))
    setSelectedId(null)
    setActiveTab('templates')
    showToast(`Created “${newBoard.name}”`)
  }

  function duplicateCurrentBoard() {
    const copy: VisionBoard = {
      ...board,
      id: makeElementId('board'),
      name: `${board.name} (Copy)`.slice(0, 48),
      elements: board.elements.map(el => ({ ...el, id: makeElementId(el.kind) })),
      updatedAt: Date.now(),
    }
    commitDoc(prev => ({
      ...prev,
      activeBoardId: copy.id,
      boards: [...prev.boards, copy],
    }))
    setSelectedId(null)
    showToast(`Saved copy “${copy.name}”`)
  }

  function deleteCurrentBoard() {
    if (doc.boards.length <= 1) {
      updateActiveBoard(b => ({ ...b, elements: [] }))
      setSelectedId(null)
      showToast('Canvas cleared.')
      return
    }
    commitDoc(prev => {
      const remaining = prev.boards.filter(item => item.id !== prev.activeBoardId)
      return {
        ...prev,
        activeBoardId: remaining[0].id,
        boards: remaining,
      }
    })
    setSelectedId(null)
    showToast('Board removed.')
  }

  function applyTemplate(templateId: string) {
    const tpl = BOARD_TEMPLATES.find(item => item.id === templateId)
    if (!tpl) return
    updateActiveBoard(b => ({
      ...b,
      background: { ...tpl.background },
      elements: tpl.buildElements(),
    }))
    setSelectedId(null)
    setEditingId(null)
    showToast(`Applied “${tpl.name}”`)
  }

  async function handleExport() {
    setExporting(true)
    try {
      const { skippedExternal } = await exportBoardAsPng(board, canvasRef.current)
      showToast(
        skippedExternal
          ? 'Downloaded PNG (external CORS-blocked photo was skipped — upload it for full export).'
          : 'Vision Board downloaded as PNG!',
      )
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Export failed.')
    } finally {
      setExporting(false)
    }
  }

  const filteredStickers =
    stickerCat === 'all'
      ? STICKER_CATALOG
      : STICKER_CATALOG.filter(item => item.category === stickerCat)

  const orderedLayers = useMemo(() => [...board.elements].reverse(), [board.elements])

  const bgStyle = getBackgroundStyle(board.background)

  return (
    <section className="vision-studio">
      {/* Top Studio Toolbar */}
      <header className="vs-topbar">
        <div className="vs-topbar-left">
          <div className="vs-board-select-wrap">
            <select
              aria-label="Choose vision board"
              value={board.id}
              onChange={event => {
                commitDoc(prev => ({ ...prev, activeBoardId: event.target.value }), false)
                setSelectedId(null)
                setEditingId(null)
              }}
            >
              {doc.boards.map(item => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <button type="button" className="vs-icon-btn" title="New board" aria-label="Create new board" onClick={createNewBoard}>
              <Plus size={15} />
            </button>
          </div>
          <span className={`vs-save-pill ${saveState === 'full' ? 'is-warn' : ''}`}>
            {saveState === 'saved'
              ? `Saved · ${new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
              : 'Storage full'}
          </span>
        </div>

        <div className="vs-topbar-center">
          <button type="button" className="vs-icon-btn" onClick={undo} disabled={!history.length} title="Undo (Ctrl+Z)" aria-label="Undo">
            <Undo2 size={15} />
          </button>
          <button type="button" className="vs-icon-btn" onClick={redo} disabled={!future.length} title="Redo (Ctrl+Shift+Z)" aria-label="Redo">
            <Redo2 size={15} />
          </button>
          <span className="vs-divider" aria-hidden="true" />
          <button
            type="button"
            className={`vs-icon-btn ${showGrid ? 'is-active' : ''}`}
            onClick={() => setShowGrid(v => !v)}
            title="Toggle alignment grid"
            aria-label="Toggle alignment grid"
          >
            <Grid2x2 size={15} />
          </button>
          <button
            type="button"
            className={`vs-chip-toggle ${snapGrid ? 'is-active' : ''}`}
            onClick={() => setSnapGrid(v => !v)}
            title="Snap elements when dragging"
          >
            Snap
          </button>
          <span className="vs-divider" aria-hidden="true" />
          <button
            type="button"
            className="vs-icon-btn"
            aria-label="Zoom out"
            onClick={() => setZoomMode(Number(Math.max(0.3, scale - 0.1).toFixed(2)))}
          >
            <Minus size={14} />
          </button>
          <button
            type="button"
            className="vs-zoom-label"
            onClick={() => setZoomMode('fit')}
            title="Fit to screen"
          >
            {Math.round(scale * 100)}%
          </button>
          <button
            type="button"
            className="vs-icon-btn"
            aria-label="Zoom in"
            onClick={() => setZoomMode(Number(Math.min(1.6, scale + 0.1).toFixed(2)))}
          >
            <Plus size={14} />
          </button>
        </div>

        <div className="vs-topbar-right">
          <button
            type="button"
            className="vs-secondary-btn"
            onClick={() => setInspectorOpen(v => !v)}
          >
            {inspectorOpen ? 'Hide style' : 'Edit style'}
          </button>
          <button
            type="button"
            className={`vs-save-btn ${justSaved ? 'is-saved' : ''}`}
            onClick={handleManualSave}
            title="Save Vision Board (Ctrl+S)"
          >
            {justSaved ? <Check size={14} /> : <Save size={14} />}
            <span>{justSaved ? 'Saved' : 'Save'}</span>
          </button>
          <button
            type="button"
            className="vs-primary-btn"
            onClick={() => void handleExport()}
            disabled={exporting}
          >
            <Download size={14} />
            <span>{exporting ? 'Exporting…' : 'Download PNG'}</span>
          </button>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <div className={`vs-workspace ${panelOpen ? '' : 'is-rail-collapsed'} ${inspectorOpen ? '' : 'is-inspector-hidden'}`}>
        {/* Left Tool Rail */}
        <nav className="vs-rail" aria-label="Vision Board tools">
          {RAIL_ITEMS.map(item => {
            const Icon = item.icon
            const active = activeTab === item.id && panelOpen
            return (
              <button
                key={item.id}
                type="button"
                className={active ? 'is-active' : ''}
                onClick={() => {
                  if (activeTab === item.id && panelOpen) {
                    setPanelOpen(false)
                  } else {
                    setActiveTab(item.id)
                    setPanelOpen(true)
                  }
                }}
              >
                <Icon size={17} strokeWidth={1.75} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        {/* Left Tool Drawer */}
        {panelOpen && (
          <aside className="vs-drawer" aria-label={`${activeTab} panel`}>
            <div className="vs-drawer-head">
              <h3>{RAIL_ITEMS.find(item => item.id === activeTab)?.label}</h3>
              <button type="button" className="vs-icon-btn" aria-label="Close panel" onClick={() => setPanelOpen(false)}>
                <X size={14} />
              </button>
            </div>

            <div className="vs-drawer-body">
              {activeTab === 'stickers' && (
                <>
                  <div className="vs-mini-tabs">
                    {(['all', 'icons', 'tapes', 'badges'] as const).map(cat => (
                      <button
                        key={cat}
                        type="button"
                        className={stickerCat === cat ? 'is-active' : ''}
                        onClick={() => setStickerCat(cat)}
                      >
                        {cat === 'all' ? 'All' : cat === 'icons' ? 'Icons' : cat === 'tapes' ? 'Tapes' : 'Stamps'}
                      </button>
                    ))}
                  </div>
                  <div className="vs-sticker-grid">
                    {filteredStickers.map(meta => (
                      <button
                        key={meta.id}
                        type="button"
                        className="vs-sticker-tile"
                        title={`Add ${meta.label}`}
                        onClick={() => addSticker(meta.id)}
                      >
                        <div className="vs-sticker-preview">
                          <VisionStickerSvg stickerId={meta.id} color={meta.defaultColor} accent={meta.defaultAccent} />
                        </div>
                        <span>{meta.label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {activeTab === 'text' && (
                <div className="vs-text-presets">
                  <button type="button" className="vs-text-preset is-h1" onClick={() => addTextPreset('heading')}>
                    Add a heading
                  </button>
                  <button type="button" className="vs-text-preset is-h2" onClick={() => addTextPreset('subheading')}>
                    Add a subheading
                  </button>
                  <button type="button" className="vs-text-preset is-body" onClick={() => addTextPreset('body')}>
                    Add a little body text
                  </button>
                  <button type="button" className="vs-text-preset is-quote" onClick={() => addTextPreset('quote')}>
                    “Add an italic quote”
                  </button>
                  <div className="vs-drawer-section">
                    <span className="section-kicker">CARDS & NOTES</span>
                    <div className="vs-stack-btns">
                      <button type="button" className="vs-block-btn" onClick={() => addTextPreset('note')}>
                        + Sticky Note
                      </button>
                      <button type="button" className="vs-block-btn" onClick={() => addTextPreset('card')}>
                        + Vision Goal Card
                      </button>
                      <button type="button" className="vs-block-btn" onClick={() => addTextPreset('date')}>
                        + Label Pill Badge
                      </button>
                    </div>
                  </div>
                  <p className="vs-hint">Tip: Double-click any text or card on the board to edit right inside it.</p>
                </div>
              )}

              {activeTab === 'photos' && (
                <div className="vs-photos-panel">
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={event => {
                      void addPhotoFile(event.target.files?.[0])
                      event.currentTarget.value = ''
                    }}
                  />
                  <button type="button" className="vs-upload-box" onClick={() => photoInputRef.current?.click()}>
                    <Upload size={18} strokeWidth={1.75} />
                    <strong>Upload photo or PNG sticker</strong>
                    <small>JPG, PNG, WebP · transparent stickers supported</small>
                  </button>

                  <div className="vs-drawer-section">
                    <span className="section-kicker">PASTE IMAGE URL</span>
                    <div className="vs-url-row">
                      <input
                        type="url"
                        value={photoUrl}
                        onChange={event => setPhotoUrl(event.target.value)}
                        placeholder="https://i.pinimg.com/..."
                      />
                      <button
                        type="button"
                        className="vs-small-primary"
                        onClick={() => addPhotoUrl(photoUrl)}
                        disabled={!photoUrl.trim()}
                      >
                        Add
                      </button>
                    </div>
                    {photoUrl.trim() && getImageUrlIssue(photoUrl) && (
                      <small className="vs-inline-warn">{getImageUrlIssue(photoUrl)}</small>
                    )}
                  </div>

                  <div className="vs-drawer-section">
                    <span className="section-kicker">FROM YOUR PINTEREST HUB</span>
                    {savedPins.length ? (
                      <div className="vs-pin-thumbs">
                        {savedPins.map(pin => (
                          <button
                            key={pin.pinId}
                            type="button"
                            className="vs-pin-thumb"
                            title={`Place “${pin.title}” on board`}
                            onClick={() => addPhotoUrl(pin.image, pin.title, 'taped')}
                          >
                            <img src={pin.image} alt={pin.title} referrerPolicy="no-referrer" />
                            <span>{pin.title}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="vs-hint">No saved Pins yet. Add photos in Pinterest Hub or upload directly above.</p>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'shapes' && (
                <div className="vs-shape-grid">
                  {SHAPE_PRESETS.map(preset => (
                    <button
                      key={preset.kind}
                      type="button"
                      className="vs-shape-tile"
                      onClick={() => addShape(preset)}
                    >
                      <span className={`vs-shape-preview is-${preset.kind}`} style={{ background: preset.bg }} />
                      <small>{preset.label}</small>
                    </button>
                  ))}
                </div>
              )}

              {activeTab === 'background' && (
                <div className="vs-bg-panel">
                  <div className="vs-drawer-section">
                    <span className="section-kicker">CUSTOM COLOR</span>
                    <div className="vs-color-row">
                      <input
                        type="color"
                        aria-label="Custom background color"
                        value={board.background.color || '#f8f3ea'}
                        onChange={event => applyBackgroundPatch({ type: 'solid', color: event.target.value })}
                      />
                      <span>{board.background.color}</span>
                    </div>
                  </div>

                  <div className="vs-drawer-section">
                    <span className="section-kicker">SOLID COLORS</span>
                    <div className="vs-swatch-grid">
                      {SOLID_BACKGROUNDS.map(item => (
                        <button
                          key={item.id}
                          type="button"
                          className={`vs-bg-swatch ${board.background.type === 'solid' && board.background.color === item.color ? 'is-active' : ''}`}
                          style={{ background: item.color }}
                          title={item.label}
                          aria-label={item.label}
                          onClick={() => applyBackgroundPatch({ type: 'solid', color: item.color, patternColor: item.patternColor })}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="vs-drawer-section">
                    <span className="section-kicker">GRADIENTS</span>
                    <div className="vs-swatch-grid">
                      {GRADIENT_BACKGROUNDS.map(item => (
                        <button
                          key={item.id}
                          type="button"
                          className={`vs-bg-swatch is-wide ${board.background.type === 'gradient' && board.background.gradient === item.css ? 'is-active' : ''}`}
                          style={{ background: item.css }}
                          title={item.label}
                          aria-label={item.label}
                          onClick={() => applyBackgroundPatch({ type: 'gradient', gradient: item.css, color: item.color })}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="vs-drawer-section">
                    <span className="section-kicker">PAPER TEXTURE</span>
                    <div className="vs-pattern-grid">
                      {PATTERN_OPTIONS.map(item => (
                        <button
                          key={item.id}
                          type="button"
                          className={board.background.pattern === item.id ? 'is-active' : ''}
                          onClick={() => applyBackgroundPatch({ pattern: item.id as VisionPattern })}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="vs-drawer-section">
                    <span className="section-kicker">CUSTOM BACKGROUND IMAGE</span>
                    <input
                      ref={bgInputRef}
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={event => {
                        void setBackgroundFile(event.target.files?.[0])
                        event.currentTarget.value = ''
                      }}
                    />
                    <button type="button" className="vs-block-btn" onClick={() => bgInputRef.current?.click()}>
                      <Upload size={13} /> Upload backdrop image
                    </button>
                    <div className="vs-url-row">
                      <input
                        type="url"
                        value={bgImageUrl}
                        onChange={event => setBgImageUrl(event.target.value)}
                        placeholder="https://... backdrop URL"
                      />
                      <button
                        type="button"
                        className="vs-small-primary"
                        onClick={() => {
                          if (!isValidHttpUrl(bgImageUrl.trim()) || getImageUrlIssue(bgImageUrl)) {
                            showToast(getImageUrlIssue(bgImageUrl) || 'Paste a valid direct image URL.')
                            return
                          }
                          applyBackgroundPatch({ type: 'image', imageUrl: bgImageUrl.trim(), overlay: board.background.overlay ?? 0.2 })
                          setBgImageUrl('')
                        }}
                      >
                        Set
                      </button>
                    </div>
                    {board.background.type === 'image' && (
                      <label className="vs-slider-label">
                        Dim overlay ({Math.round((board.background.overlay ?? 0) * 100)}%)
                        <input
                          type="range"
                          min="0"
                          max="0.7"
                          step="0.05"
                          value={board.background.overlay ?? 0.2}
                          onChange={event => applyBackgroundPatch({ overlay: Number(event.target.value) })}
                        />
                      </label>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'templates' && (
                <div className="vs-template-list">
                  <p className="vs-hint">Pick a layout to replace this board, or click + above to create a fresh board first.</p>
                  {BOARD_TEMPLATES.map(tpl => (
                    <button
                      key={tpl.id}
                      type="button"
                      className="vs-template-card"
                      onClick={() => applyTemplate(tpl.id)}
                    >
                      <span
                        className="vs-template-swatch"
                        style={getBackgroundStyle(tpl.background)}
                      />
                      <div>
                        <strong>{tpl.name}</strong>
                        <small>{tpl.description}</small>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {activeTab === 'layers' && (
                <div className="vs-layers-list">
                  {orderedLayers.length ? (
                    orderedLayers.map(el => (
                      <div
                        key={el.id}
                        className={`vs-layer-row ${selectedId === el.id ? 'is-selected' : ''}`}
                        onClick={() => setSelectedId(el.id)}
                      >
                        <span className="vs-layer-name">
                          {el.label || el.text?.slice(0, 22) || el.kind}
                        </span>
                        <div className="vs-layer-actions">
                          <button type="button" aria-label="Move layer up" onClick={e => { e.stopPropagation(); moveLayer(el.id, 'up') }}>
                            <ArrowUp size={12} />
                          </button>
                          <button type="button" aria-label="Move layer down" onClick={e => { e.stopPropagation(); moveLayer(el.id, 'down') }}>
                            <ArrowDown size={12} />
                          </button>
                          <button
                            type="button"
                            aria-label={el.hidden ? 'Show layer' : 'Hide layer'}
                            onClick={e => { e.stopPropagation(); updateElement(el.id, { hidden: !el.hidden }) }}
                          >
                            {el.hidden ? <EyeOff size={12} /> : <Eye size={12} />}
                          </button>
                          <button
                            type="button"
                            aria-label={el.locked ? 'Unlock layer' : 'Lock layer'}
                            onClick={e => { e.stopPropagation(); updateElement(el.id, { locked: !el.locked }) }}
                          >
                            {el.locked ? <Lock size={12} /> : <Unlock size={12} />}
                          </button>
                          <button type="button" aria-label="Delete layer" onClick={e => { e.stopPropagation(); deleteElement(el.id) }}>
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="vs-hint">Your canvas is empty. Add stickers, text, shapes, or photos from the left rail.</p>
                  )}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* Center Interactive Canvas Stage */}
        <main
          ref={stageRef}
          className={`vs-stage ${dropActive ? 'is-drop-active' : ''}`}
          onPointerDown={() => {
            setSelectedId(null)
            setEditingId(null)
          }}
          onDragOver={event => {
            event.preventDefault()
            setDropActive(true)
          }}
          onDragLeave={() => setDropActive(false)}
          onDrop={event => {
            event.preventDefault()
            setDropActive(false)
            const file = event.dataTransfer.files?.[0]
            if (file) void addPhotoFile(file)
          }}
        >
          <div
            className="vs-canvas-scaler"
            style={{ width: board.width * scale, height: board.height * scale }}
          >
            <div
              ref={canvasRef}
              className="vs-canvas"
              style={{
                width: board.width,
                height: board.height,
                transform: `scale(${scale})`,
                ['--inv-scale' as string]: String(Number((1 / Math.max(0.25, scale)).toFixed(3))),
                ...bgStyle,
              }}
            >
              {board.background.type === 'image' && board.background.imageUrl && (
                <>
                  <img
                    src={board.background.imageUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="vs-bg-photo"
                  />
                  {board.background.overlay ? (
                    <div
                      className="vs-bg-overlay"
                      style={{ background: `rgba(18, 15, 14, ${board.background.overlay})` }}
                    />
                  ) : null}
                </>
              )}

              {showGrid && <div className="vs-align-grid" aria-hidden="true" />}

              {board.elements.length === 0 && (
                <div className="vs-canvas-empty">
                  <Sparkles size={22} strokeWidth={1.6} />
                  <strong>Your blank canvas is ready</strong>
                  <small>Add stickers, text, photos, or drop an image right here.</small>
                </div>
              )}

              {board.elements.map(el => {
                if (el.hidden) return null
                const isSelected = selectedId === el.id
                const isEditing = editingId === el.id
                return (
                  <div
                    key={el.id}
                    data-vision-el={el.id}
                    className={`vs-el vs-el-${el.kind} ${isSelected ? 'is-selected' : ''} ${el.locked ? 'is-locked' : ''}`}
                    style={{
                      left: el.x,
                      top: el.y,
                      width: el.width,
                      height: el.height,
                      opacity: el.opacity ?? 1,
                      transform: `rotate(${el.rotation || 0}deg)`,
                    }}
                    onPointerDown={event => startMove(event, el)}
                    onDoubleClick={event => {
                      event.stopPropagation()
                      if (el.locked) return
                      if (el.kind === 'text' || el.kind === 'note' || el.kind === 'card') {
                        setSelectedId(el.id)
                        setEditingId(el.id)
                      }
                    }}
                  >
                    <div
                      className="vs-el-inner"
                      style={{ transform: el.flipX ? 'scaleX(-1)' : undefined }}
                    >
                      {el.kind === 'sticker' && (
                        <VisionStickerSvg
                          stickerId={el.stickerId || 'sparkle'}
                          color={el.color}
                          accent={el.accentColor}
                        />
                      )}

                      {el.kind === 'shape' && (
                        <div
                          className={`vs-shape-body is-${el.shapeKind || 'rect'}`}
                          style={{
                            background: el.bgColor || '#e8c7c8',
                            border: el.borderWidth ? `${el.borderWidth}px solid ${el.borderColor || 'rgba(0,0,0,0.1)'}` : undefined,
                            borderRadius:
                              el.shapeKind === 'circle'
                                ? '50%'
                                : el.shapeKind === 'pill'
                                  ? '999px'
                                  : el.shapeKind === 'arch'
                                    ? '999px 999px 10px 10px'
                                    : el.shapeKind === 'diamond'
                                      ? 0
                                      : el.radius ?? 16,
                            clipPath:
                              el.shapeKind === 'diamond'
                                ? 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)'
                                : undefined,
                            boxShadow: el.shadow ? '0 10px 26px rgba(20, 14, 10, 0.14)' : undefined,
                          }}
                        />
                      )}

                      {el.kind === 'text' && (
                        <div
                          className="vs-text-body"
                          style={{
                            fontFamily: FONT_FAMILY_CSS[el.fontFamily || 'serif'],
                            fontSize: el.fontSize ?? 32,
                            fontWeight: el.fontWeight ?? 600,
                            fontStyle: el.italic ? 'italic' : 'normal',
                            textTransform: el.uppercase ? 'uppercase' : 'none',
                            textAlign: el.align || 'left',
                            color: el.color || '#1a1817',
                            background: el.bgColor || 'transparent',
                            borderRadius: el.radius ?? 10,
                            padding: el.bgColor && el.bgColor !== 'transparent' ? '6px 14px' : '2px 4px',
                          }}
                        >
                          {isEditing ? (
                            <textarea
                              autoFocus
                              value={el.text || ''}
                              onPointerDown={e => e.stopPropagation()}
                              onChange={e => updateElement(el.id, { text: e.target.value }, false)}
                              onBlur={() => setEditingId(null)}
                            />
                          ) : (
                            <span>{el.text || 'Double-click to type'}</span>
                          )}
                        </div>
                      )}

                      {(el.kind === 'note' || el.kind === 'card') && (
                        <div
                          className={`vs-card-body is-${el.kind}`}
                          style={{
                            background: el.bgColor || '#fffdfa',
                            color: el.color || '#1a1817',
                            borderRadius: el.radius ?? (el.kind === 'note' ? 6 : 16),
                            border: el.borderWidth ? `${el.borderWidth}px solid ${el.borderColor || 'rgba(0,0,0,0.08)'}` : undefined,
                            boxShadow: el.shadow ? '0 12px 28px rgba(22, 14, 10, 0.14)' : undefined,
                          }}
                        >
                          {el.kind === 'card' && el.accentColor && (
                            <span className="vs-card-accent" style={{ background: el.accentColor }} />
                          )}
                          {el.kicker && (
                            <span className="vs-card-kicker" style={{ color: el.accentColor || '#b8292f' }}>
                              {el.kicker}
                            </span>
                          )}
                          {isEditing ? (
                            <textarea
                              autoFocus
                              value={el.text || ''}
                              style={{ fontFamily: FONT_FAMILY_CSS[el.fontFamily || (el.kind === 'note' ? 'sans' : 'serif')], fontSize: el.fontSize ?? (el.kind === 'note' ? 16 : 23) }}
                              onPointerDown={e => e.stopPropagation()}
                              onChange={e => updateElement(el.id, { text: e.target.value }, false)}
                              onBlur={() => setEditingId(null)}
                            />
                          ) : (
                            <div
                              className="vs-card-main"
                              style={{
                                fontFamily: FONT_FAMILY_CSS[el.fontFamily || (el.kind === 'note' ? 'sans' : 'serif')],
                                fontSize: el.fontSize ?? (el.kind === 'note' ? 16 : 23),
                                fontWeight: el.fontWeight ?? (el.kind === 'note' ? 400 : 600),
                                fontStyle: el.italic ? 'italic' : 'normal',
                                textAlign: el.align || 'left',
                              }}
                            >
                              {el.text}
                            </div>
                          )}
                          {el.subtext && <p className="vs-card-sub">{el.subtext}</p>}
                        </div>
                      )}

                      {el.kind === 'image' && (
                        <div
                          className={`vs-photo-body frame-${el.frame || 'rounded'}`}
                          style={{
                            borderRadius: el.frame === 'rounded' ? el.radius ?? 16 : undefined,
                            boxShadow: el.shadow ? '0 14px 30px rgba(20, 14, 10, 0.18)' : undefined,
                            border: el.borderWidth ? `${el.borderWidth}px solid ${el.borderColor || '#fffdfa'}` : undefined,
                          }}
                        >
                          {el.frame === 'taped' && <span className="vs-photo-tape" aria-hidden="true" />}
                          {brokenEls[el.id] ? (
                            <div className="vs-photo-broken">
                              <Images size={20} strokeWidth={1.6} />
                              <small>Image unavailable</small>
                            </div>
                          ) : (
                            <img
                              src={el.src}
                              alt={el.caption || el.label || 'Vision board photo'}
                              referrerPolicy="no-referrer"
                              draggable={false}
                              style={{ objectFit: el.fit || 'cover' }}
                              onError={() => setBrokenEls(prev => ({ ...prev, [el.id]: true }))}
                            />
                          )}
                          {el.frame === 'polaroid' && (
                            <span className="vs-polaroid-cap">{el.caption || 'Memory'}</span>
                          )}
                        </div>
                      )}
                    </div>

                    {isSelected && (
                      <>
                        <div
                          className="vs-floating-bar"
                          onPointerDown={e => e.stopPropagation()}
                        >
                          <button type="button" title="Duplicate" aria-label="Duplicate element" onClick={() => duplicateElement(el.id)}>
                            <Copy size={12} />
                          </button>
                          <button type="button" title="Bring forward" aria-label="Bring forward" onClick={() => moveLayer(el.id, 'up')}>
                            <ArrowUp size={12} />
                          </button>
                          <button type="button" title="Send backward" aria-label="Send backward" onClick={() => moveLayer(el.id, 'down')}>
                            <ArrowDown size={12} />
                          </button>
                          <button type="button" title="Flip horizontal" aria-label="Flip horizontal" onClick={() => updateElement(el.id, { flipX: !el.flipX })}>
                            <FlipHorizontal2 size={12} />
                          </button>
                          <button
                            type="button"
                            title={el.locked ? 'Unlock' : 'Lock'}
                            aria-label={el.locked ? 'Unlock element' : 'Lock element'}
                            onClick={() => updateElement(el.id, { locked: !el.locked })}
                          >
                            {el.locked ? <Lock size={12} /> : <Unlock size={12} />}
                          </button>
                          <button type="button" title="Delete" aria-label="Delete element" className="is-danger" onClick={() => deleteElement(el.id)}>
                            <Trash2 size={12} />
                          </button>
                        </div>

                        {!el.locked && (
                          <>
                            <span className="vs-handle vs-h-nw" onPointerDown={e => startResize(e, el, 'nw')} />
                            <span className="vs-handle vs-h-ne" onPointerDown={e => startResize(e, el, 'ne')} />
                            <span className="vs-handle vs-h-sw" onPointerDown={e => startResize(e, el, 'sw')} />
                            <span className="vs-handle vs-h-se" onPointerDown={e => startResize(e, el, 'se')} />
                            <button
                              type="button"
                              className="vs-rotate-handle"
                              aria-label="Rotate element"
                              onPointerDown={e => startRotate(e, el)}
                            >
                              <RotateCw size={11} />
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {toast && (
            <div className="vs-toast" role="status">
              {toast}
            </div>
          )}
        </main>

        {/* Right Style Inspector */}
        {inspectorOpen && (
          <aside className="vs-inspector" aria-label="Style inspector">
            {selectedEl ? (
              <div className="vs-insp-body">
                <div className="vs-insp-head">
                  <span className="section-kicker">{selectedEl.kind.toUpperCase()}</span>
                  <button type="button" className="vs-icon-btn" aria-label="Delete selected" onClick={() => deleteElement(selectedEl.id)}>
                    <Trash2 size={13} />
                  </button>
                </div>

                {(selectedEl.kind === 'text' || selectedEl.kind === 'note' || selectedEl.kind === 'card') && (
                  <>
                    {(selectedEl.kind === 'note' || selectedEl.kind === 'card') && (
                      <label className="vs-field">
                        Label
                        <input
                          value={selectedEl.kicker || ''}
                          onChange={e => updateElement(selectedEl.id, { kicker: e.target.value })}
                          placeholder="e.g. WELLBEING"
                        />
                      </label>
                    )}
                    <label className="vs-field">
                      Text
                      <textarea
                        rows={3}
                        value={selectedEl.text || ''}
                        onChange={e => updateElement(selectedEl.id, { text: e.target.value })}
                      />
                    </label>
                    {selectedEl.kind === 'card' && (
                      <label className="vs-field">
                        Supporting note
                        <textarea
                          rows={2}
                          value={selectedEl.subtext || ''}
                          onChange={e => updateElement(selectedEl.id, { subtext: e.target.value })}
                        />
                      </label>
                    )}

                    <label className="vs-field">
                      Font style
                      <select
                        value={selectedEl.fontFamily || 'serif'}
                        onChange={e => updateElement(selectedEl.id, { fontFamily: e.target.value as VisionFontFamily })}
                      >
                        <option value="serif">Editorial Serif</option>
                        <option value="sans">Clean Sans</option>
                        <option value="script">Handwritten Script</option>
                        <option value="mono">Typewriter Mono</option>
                      </select>
                    </label>

                    <label className="vs-slider-label">
                      Size ({selectedEl.fontSize ?? 24}px)
                      <input
                        type="range"
                        min="11"
                        max="92"
                        value={selectedEl.fontSize ?? 24}
                        onChange={e => updateElement(selectedEl.id, { fontSize: Number(e.target.value) })}
                      />
                    </label>

                    <div className="vs-btn-group">
                      <button
                        type="button"
                        className={(selectedEl.fontWeight ?? 600) >= 600 ? 'is-active' : ''}
                        onClick={() => updateElement(selectedEl.id, { fontWeight: (selectedEl.fontWeight ?? 600) >= 600 ? 400 : 700 })}
                      >
                        <strong>B</strong>
                      </button>
                      <button
                        type="button"
                        className={selectedEl.italic ? 'is-active' : ''}
                        onClick={() => updateElement(selectedEl.id, { italic: !selectedEl.italic })}
                      >
                        <em>I</em>
                      </button>
                      <button
                        type="button"
                        className={selectedEl.uppercase ? 'is-active' : ''}
                        onClick={() => updateElement(selectedEl.id, { uppercase: !selectedEl.uppercase })}
                      >
                        AA
                      </button>
                      <button type="button" className={selectedEl.align === 'left' || !selectedEl.align ? 'is-active' : ''} onClick={() => updateElement(selectedEl.id, { align: 'left' })} aria-label="Align left">
                        <AlignLeft size={13} />
                      </button>
                      <button type="button" className={selectedEl.align === 'center' ? 'is-active' : ''} onClick={() => updateElement(selectedEl.id, { align: 'center' })} aria-label="Align center">
                        <AlignCenter size={13} />
                      </button>
                      <button type="button" className={selectedEl.align === 'right' ? 'is-active' : ''} onClick={() => updateElement(selectedEl.id, { align: 'right' })} aria-label="Align right">
                        <AlignRight size={13} />
                      </button>
                    </div>
                  </>
                )}

                {selectedEl.kind === 'image' && (
                  <>
                    <div className="vs-drawer-section">
                      <span className="section-kicker">FRAME STYLE</span>
                      <div className="vs-pattern-grid">
                        {IMAGE_FRAMES.map(f => (
                          <button
                            key={f.id}
                            type="button"
                            className={(selectedEl.frame || 'rounded') === f.id ? 'is-active' : ''}
                            onClick={() => updateElement(selectedEl.id, { frame: f.id })}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {selectedEl.frame === 'polaroid' && (
                      <label className="vs-field">
                        Polaroid caption
                        <input
                          value={selectedEl.caption || ''}
                          onChange={e => updateElement(selectedEl.id, { caption: e.target.value })}
                          placeholder="Write a memory…"
                        />
                      </label>
                    )}
                    <div className="vs-btn-group">
                      <button
                        type="button"
                        className={(selectedEl.fit || 'cover') === 'cover' ? 'is-active' : ''}
                        onClick={() => updateElement(selectedEl.id, { fit: 'cover' })}
                      >
                        Fill
                      </button>
                      <button
                        type="button"
                        className={selectedEl.fit === 'contain' ? 'is-active' : ''}
                        onClick={() => updateElement(selectedEl.id, { fit: 'contain' })}
                      >
                        Fit
                      </button>
                    </div>
                  </>
                )}

                {/* Color controls */}
                {selectedEl.kind !== 'image' && (
                  <div className="vs-drawer-section">
                    <span className="section-kicker">
                      {selectedEl.kind === 'shape' ? 'FILL COLOR' : selectedEl.kind === 'sticker' ? 'PRIMARY COLOR' : 'TEXT COLOR'}
                    </span>
                    <div className="vs-mini-swatches">
                      {COLOR_SWATCHES.map(hex => (
                        <button
                          key={hex}
                          type="button"
                          style={{ background: hex }}
                          aria-label={`Color ${hex}`}
                          onClick={() =>
                            updateElement(
                              selectedEl.id,
                              selectedEl.kind === 'shape' ? { bgColor: hex } : { color: hex },
                            )
                          }
                        />
                      ))}
                      <input
                        type="color"
                        aria-label="Custom color"
                        value={(selectedEl.kind === 'shape' ? selectedEl.bgColor : selectedEl.color) || '#b8292f'}
                        onChange={e =>
                          updateElement(
                            selectedEl.id,
                            selectedEl.kind === 'shape' ? { bgColor: e.target.value } : { color: e.target.value },
                          )
                        }
                      />
                    </div>
                  </div>
                )}

                {(selectedEl.kind === 'sticker' || selectedEl.kind === 'card' || selectedEl.kind === 'note') && (
                  <div className="vs-drawer-section">
                    <span className="section-kicker">
                      {selectedEl.kind === 'sticker' ? 'ACCENT COLOR' : 'PAPER / CARD COLOR'}
                    </span>
                    <div className="vs-mini-swatches">
                      {COLOR_SWATCHES.map(hex => (
                        <button
                          key={hex}
                          type="button"
                          style={{ background: hex }}
                          aria-label={`Accent ${hex}`}
                          onClick={() =>
                            updateElement(
                              selectedEl.id,
                              selectedEl.kind === 'sticker' ? { accentColor: hex } : { bgColor: hex },
                            )
                          }
                        />
                      ))}
                    </div>
                  </div>
                )}

                {selectedEl.kind === 'text' && (
                  <div className="vs-drawer-section">
                    <span className="section-kicker">HIGHLIGHT BOX</span>
                    <div className="vs-mini-swatches">
                      <button
                        type="button"
                        className="vs-swatch-clear"
                        onClick={() => updateElement(selectedEl.id, { bgColor: 'transparent' })}
                        title="No highlight"
                      >
                        ×
                      </button>
                      {['#b8292f', '#d9a416', '#f7eccb', '#f9eded', '#e1e8d9', '#1a1817'].map(hex => (
                        <button
                          key={hex}
                          type="button"
                          style={{ background: hex }}
                          onClick={() => updateElement(selectedEl.id, { bgColor: hex })}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <label className="vs-slider-label">
                  Opacity ({Math.round((selectedEl.opacity ?? 1) * 100)}%)
                  <input
                    type="range"
                    min="0.15"
                    max="1"
                    step="0.05"
                    value={selectedEl.opacity ?? 1}
                    onChange={e => updateElement(selectedEl.id, { opacity: Number(e.target.value) })}
                  />
                </label>

                <label className="vs-slider-label">
                  Rotation ({selectedEl.rotation || 0}°)
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    value={selectedEl.rotation || 0}
                    onChange={e => updateElement(selectedEl.id, { rotation: Number(e.target.value) })}
                  />
                </label>

                {(selectedEl.kind === 'shape' || selectedEl.kind === 'card' || selectedEl.kind === 'note' || selectedEl.kind === 'image') && (
                  <label className="vs-check-row">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedEl.shadow)}
                      onChange={e => updateElement(selectedEl.id, { shadow: e.target.checked })}
                    />
                    Soft drop shadow
                  </label>
                )}
              </div>
            ) : (
              <div className="vs-insp-body">
                <div className="vs-insp-head">
                  <span className="section-kicker">BOARD SETTINGS</span>
                </div>
                <label className="vs-field">
                  Board name
                  <input
                    value={board.name}
                    onChange={e => updateActiveBoard(b => ({ ...b, name: e.target.value.slice(0, 48) }))}
                  />
                </label>
                <div className="vs-drawer-section">
                  <span className="section-kicker">CANVAS SIZE</span>
                  <div className="vs-stack-btns">
                    {BOARD_SIZE_PRESETS.map(size => (
                      <button
                        key={size.id}
                        type="button"
                        className={`vs-block-btn ${board.width === size.width && board.height === size.height ? 'is-active' : ''}`}
                        onClick={() => updateActiveBoard(b => ({ ...b, width: size.width, height: size.height }))}
                      >
                        {size.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="vs-drawer-section">
                  <span className="section-kicker">QUICK BACKDROP</span>
                  <div className="vs-mini-swatches">
                    {SOLID_BACKGROUNDS.slice(0, 6).map(item => (
                      <button
                        key={item.id}
                        type="button"
                        style={{ background: item.color }}
                        title={item.label}
                        onClick={() => applyBackgroundPatch({ type: 'solid', color: item.color, patternColor: item.patternColor })}
                      />
                    ))}
                  </div>
                </div>
                <p className="vs-hint">
                  {board.elements.length} {board.elements.length === 1 ? 'item' : 'items'} on this board. Click any item to edit fonts, colors, frames, and layers.
                </p>
                <button type="button" className="vs-block-btn" onClick={duplicateCurrentBoard}>
                  <Copy size={13} /> Save as a copy
                </button>
                <button type="button" className="vs-danger-btn" onClick={deleteCurrentBoard}>
                  <Trash2 size={13} />
                  {doc.boards.length > 1 ? 'Delete this board' : 'Clear canvas'}
                </button>
              </div>
            )}
          </aside>
        )}
      </div>
    </section>
  )
}
