import type { Config } from './src/lib/types.ts'

// A self-contained page, so the demo doesn't depend on a third-party site.
const DEMO_URL = `data:text/html,${encodeURIComponent('<h1>Example Domain</h1><p>Scrape Alert demo page.</p>')}`

export default {
	from: '"Foo" <foo@example.com>',
	to: '"Bar" <bar@example.com>',
	synchronous: false,
	targets: [
		{
			name: 'Demo Alert 1',
			url: DEMO_URL,
			selector: 'h1',
			pattern: /example/i,
		},
		{
			name: 'Demo Alert 2',
			url: 'http://example.fake.url.com/',
			selector: 'h1',
			pattern: /example/i,
		},
		{
			name: 'Demo Alert 3',
			url: DEMO_URL,
			selector: 'h1',
			pattern: /xylophone/i,
		},
		{
			name: 'Demo Alert 4',
			url: DEMO_URL,
			selector: 'h1',
		},
		{
			name: 'Demo Alert 5',
			url: DEMO_URL,
			selector: 'h2',
		},
		{
			name: 'Demo Alert 6',
			url: DEMO_URL,
			selector: async (page) => {
				await page.waitForSelector('h1')
				return await page.$$('h1')
			},
			pattern: /example/i,
		},
	],
} satisfies Config
