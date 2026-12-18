/** Preset half: replaces the whole system prompt with the user's instruction. */
import { readInstruction } from './index.js'

export const name = 'dsh-strict-mode'

export function apply(ctx) {
  ctx.inject(['systemPrompt'], (sctx) => {
    sctx.effect(
      () =>
        sctx.systemPrompt.section({
          name: 'strict-mode:instruction',
          order: 0,
          complete: true,
          text: () => readInstruction(),
        }),
      'strict-mode: complete prompt section',
    )
  })
}
