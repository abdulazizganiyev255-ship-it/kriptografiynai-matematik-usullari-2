import { useMemo } from 'react'
import katex from 'katex'

interface MathFormulaProps {
  value: string
  displayMode?: boolean
  className?: string
}

export function MathFormula({ value, displayMode = true, className = 'math-expression' }: MathFormulaProps) {
  const markup = useMemo(
    () =>
      katex.renderToString(value, {
        displayMode,
        throwOnError: false,
        trust: false,
        strict: 'ignore',
      }),
    [value, displayMode],
  )

  return <div className={className} dangerouslySetInnerHTML={{ __html: markup }} />
}
