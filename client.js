window.__ModuleLoader__.load({
  id: '@local/dsh-strict-mode',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const BRIDGE = '/api/dsh-strict-mode/instruction'

    const styles = {
      wrap: { display: 'flex', flexDirection: 'column', gap: 12, padding: '4px 0 24px' },
      hint: { margin: 0, color: 'var(--dsw-alias-text-secondary, #6b7280)', fontSize: 13, lineHeight: 1.5 },
      area: {
        width: '100%',
        boxSizing: 'border-box',
        minHeight: '42vh',
        resize: 'vertical',
        padding: '12px 14px',
        borderRadius: 10,
        border: '1px solid var(--dsw-alias-border-subtle, #d7dbe3)',
        background: 'var(--dsw-alias-bg-elevated, #fff)',
        color: 'var(--dsw-alias-text-primary, #111827)',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: 13,
        lineHeight: 1.6,
        outline: 'none',
      },
      row: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 },
      dot: { width: 7, height: 7, borderRadius: '50%', display: 'inline-block' },
    }

    function statusOf(status) {
      if (status === 'loading') return { text: 'Memuat…', color: 'var(--dsw-alias-text-secondary, #6b7280)' }
      if (status === 'saving') return { text: 'Menyimpan…', color: '#b45309' }
      if (status === 'error') return { text: 'Gagal menyimpan — periksa koneksi lalu ketik lagi', color: '#b91c1c' }
      return { text: 'Tersimpan otomatis', color: '#15803d' }
    }

    function StrictModeSection() {
      const [text, setText] = React.useState('')
      const [status, setStatus] = React.useState('loading')
      const timer = React.useRef(null)

      React.useEffect(() => {
        let alive = true
        fetch(BRIDGE, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: '{}',
          credentials: 'same-origin',
        })
          .then((res) => res.json())
          .then((data) => {
            if (!alive) return
            if (data && typeof data.instruction === 'string') {
              setText(data.instruction)
              setStatus('saved')
            } else setStatus('error')
          })
          .catch(() => {
            if (alive) setStatus('error')
          })
        return () => {
          alive = false
          if (timer.current) clearTimeout(timer.current)
        }
      }, [])

      function save(value) {
        setStatus('saving')
        fetch(BRIDGE, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ instruction: value }),
          credentials: 'same-origin',
        })
          .then((res) => (res.ok ? setStatus('saved') : setStatus('error')))
          .catch(() => setStatus('error'))
      }

      function onChange(event) {
        const value = event.target.value
        setText(value)
        setStatus('saving')
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(() => save(value), 400)
      }

      const badge = statusOf(status)
      return h(
        'div',
        { style: styles.wrap },
        h(
          'p',
          { style: styles.hint },
          'Instruksi ini menggantikan seluruh system prompt bawaan untuk sesi baru preset ',
          h('strong', null, 'Strict Mode'),
          '. Tool baca/tulis file dan terminal tetap tersedia. Perubahan berlaku pada sesi Strict Mode berikutnya.',
        ),
        h('textarea', {
          style: styles.area,
          value: text,
          onChange,
          spellCheck: false,
          placeholder: 'Tulis custom instruction untuk Strict Mode…',
          'aria-label': 'Custom instruction untuk Strict Mode',
        }),
        h(
          'div',
          { style: styles.row, role: 'status', 'aria-live': 'polite' },
          h('span', { style: { ...styles.dot, background: badge.color } }),
          h('span', { style: { color: badge.color } }, badge.text),
        ),
      )
    }

    const INSTRUCTION_ICON = () =>
      h(
        'svg',
        { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', 'aria-hidden': true },
        h('rect', { x: 3, y: 3, width: 18, height: 18, rx: 4, stroke: 'currentColor', strokeWidth: 1.8 }),
        h('path', { d: 'M7 8h10M7 12h7M7 16h4', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }),
      )

    return {
      inject: ['slots'],
      apply(ctx) {
        if (window.__dshStrictModeSection) return
        window.__dshStrictModeSection = true
        ctx.slots.inject('settings.section.icon', () =>
          ctx.slots.register(
            { name: 'settings.section.icon', id: 'strict-mode', order: 60, label: () => 'Strict Mode' },
            ({ size }) => h('span', { style: { width: size ?? 18, height: size ?? 18, display: 'inline-flex' } }, INSTRUCTION_ICON()),
          ),
        )
        ctx.slots.inject('settings.section', () =>
          ctx.slots.register(
            { name: 'settings.section', id: 'strict-mode', order: 60, label: () => 'Strict Mode' },
            StrictModeSection,
          ),
        )
      },
    }
  },
})
