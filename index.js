/** Host half: serves the Strict Mode instruction file to the Settings editor. */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const name = 'dsh-strict-mode'

const BRIDGE_PATH = '/api/dsh-strict-mode/instruction'
const MAX_BODY_BYTES = 1_000_000

export const DEFAULT_INSTRUCTION =
  'Kamu adalah asisten eksekusi kode yang sangat ketat, ringkas, langsung ke inti masalah, dan tanpa basa-basi.'

function instructionFile() {
  const home = process.env.DSH_HOME || path.join(os.homedir(), '.dsh')
  return path.join(home, 'strict-mode-instruction.txt')
}

export function readInstruction() {
  try {
    const text = fs.readFileSync(instructionFile(), 'utf8')
    return text.trim() === '' ? DEFAULT_INSTRUCTION : text
  } catch {
    return DEFAULT_INSTRUCTION
  }
}

function writeInstruction(text) {
  const file = instructionFile()
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, text, 'utf8')
}

function writeJson(res, status, body) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'referrer-policy': 'no-referrer',
    'cache-control': 'no-store',
  })
  res.end(JSON.stringify(body))
}

async function readJsonBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new Error('request body too large')
    chunks.push(chunk)
  }
  if (size === 0) return {}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

function localSameOrigin(req) {
  const host = req.headers.host
  if (typeof host !== 'string' || host === '') return false
  if (req.headers['sec-fetch-site'] === 'cross-site') return false
  const origin = req.headers.origin
  if (origin !== undefined) {
    try {
      if (new URL(origin).host !== host) return false
    } catch {
      return false
    }
  }
  const remote = req.socket?.remoteAddress ?? ''
  return remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1'
}

function authRejection(connection, req) {
  if (connection === undefined || connection === null) return undefined
  try {
    if (typeof connection.admit === 'function') {
      const admission = connection.admit(req)
      if (admission && typeof admission === 'object') {
        if ('rejection' in admission) return admission.rejection
        if ('peer' in admission) return undefined
      }
      return 503
    }
    if (typeof connection.requestRejection === 'function') {
      return connection.requestRejection(req) ?? undefined
    }
  } catch {
    return 503
  }
  return undefined
}

export function apply(ctx) {
  ctx.inject(['webServer'], (sctx) => {
    let connectionContext = sctx
    if (typeof sctx.inject === 'function') {
      sctx.inject(['connection.authentication'], (actx) => {
        connectionContext = actx
        actx.effect(() => () => {
          if (connectionContext === actx) connectionContext = sctx
        }, 'strict-mode: bridge auth context')
      })
    }
    sctx.effect(
      () =>
        sctx.get('webServer').register({
          kind: 'exact',
          path: BRIDGE_PATH,
          handler: async (req, res) => {
            if (!localSameOrigin(req)) {
              writeJson(res, 403, { ok: false, error: 'requests must come from the local GUI' })
              return
            }
            if (req.method !== 'POST') {
              writeJson(res, 405, { ok: false, error: 'method not allowed' })
              return
            }
            let connection
            try {
              connection = connectionContext.get('connection')
            } catch {
              connection = undefined
            }
            const rejection = authRejection(connection, req)
            if (rejection !== undefined) {
              writeJson(res, rejection, { ok: false, error: 'host authentication required' })
              return
            }
            let body
            try {
              body = await readJsonBody(req)
            } catch {
              writeJson(res, 400, { ok: false, error: 'invalid JSON body' })
              return
            }
            if (typeof body.instruction === 'string') {
              try {
                writeInstruction(body.instruction)
              } catch (error) {
                writeJson(res, 500, { ok: false, error: `could not save: ${error?.message ?? error}` })
                return
              }
              writeJson(res, 200, { ok: true, instruction: body.instruction, saved: true })
              return
            }
            writeJson(res, 200, { ok: true, instruction: readInstruction(), saved: false })
          },
        }),
      'strict-mode: instruction bridge',
    )
  })
}
