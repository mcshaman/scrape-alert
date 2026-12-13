import type { ElementHandle } from 'puppeteer'

export const HIGHLIGHT_ATTRIBUTE = 'data-scrape-alert-highlight'

const PADDING = 1
const BORDER_WIDTH = 2
const COLOR = '#ff0040'
const TINT = 'rgba(255, 0, 64, 0.1)'

/**
 * Draws a box around each element so it stands out in a screenshot. The boxes
 * are overlays added to the page, so the page's own layout is untouched.
 * Elements with no size (hidden ones) get no box. Call it after the last
 * viewport change, since boxes don't follow later reflows.
 */
export default async function highlightElements(elements: readonly ElementHandle[]): Promise<void> {
	for (const element of elements) {
		await element.evaluate(
			(node, attribute, padding, borderWidth, color, tint) => {
				const rect = node.getBoundingClientRect()
				if (rect.width === 0 && rect.height === 0) {
					return
				}

				const box = document.createElement('div')
				box.setAttribute(attribute, '')
				Object.assign(box.style, {
					position: 'absolute',
					top: '0',
					left: '0',
					margin: '0',
					boxSizing: 'border-box',
					border: `${borderWidth}px solid ${color}`,
					borderRadius: '2px',
					background: tint,
					pointerEvents: 'none',
					zIndex: '2147483647',
				})
				document.documentElement.appendChild(box)

				// Measure where the box landed and correct for it, so positioned ancestors and scrolling don't matter.
				const origin = box.getBoundingClientRect()
				const inset = padding + borderWidth
				Object.assign(box.style, {
					top: `${rect.top - origin.top - inset}px`,
					left: `${rect.left - origin.left - inset}px`,
					width: `${rect.width + inset * 2}px`,
					height: `${rect.height + inset * 2}px`,
				})
			},
			HIGHLIGHT_ATTRIBUTE,
			PADDING,
			BORDER_WIDTH,
			COLOR,
			TINT,
		)
	}
}
