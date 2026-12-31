import type { Page } from "@playwright/test";

const AUDIO_URL = "https://media.drizzy.lol/audio/**";
const CLIP_SECONDS = 30;
const CLIP = silentWav(CLIP_SECONDS);

// Every song plays as the same 30 seconds of silence, so tests don't depend on real files.
export async function stubAudio(page: Page) {
    await page.route(AUDIO_URL, (route) => {
        // Browsers can only seek if the server answers range requests.
        const range = /^bytes=(\d+)-(\d*)$/.exec(
            route.request().headers()["range"] ?? "",
        );
        if (!range)
            return route.fulfill({ contentType: "audio/wav", body: CLIP });

        const start = Number(range[1]);
        const end = Math.min(
            range[2] ? Number(range[2]) : Infinity,
            CLIP.length - 1,
        );
        return route.fulfill({
            status: 206,
            contentType: "audio/wav",
            headers: {
                "Accept-Ranges": "bytes",
                "Content-Range": `bytes ${start}-${end}/${CLIP.length}`,
            },
            body: CLIP.subarray(start, end + 1),
        });
    });
}

// The real files come with this header too, which makes a link to them a download.
export async function stubDownloads(page: Page) {
    await page.route(AUDIO_URL, (route) =>
        route.fulfill({
            contentType: "audio/wav",
            headers: { "Content-Disposition": "attachment" },
            body: CLIP,
        }),
    );
}

export async function breakAudio(page: Page) {
    await page.route(AUDIO_URL, (route) => route.fulfill({ status: 404 }));
}

// 8-bit mono, where 128 is silence.
function silentWav(seconds: number): Buffer {
    const sampleRate = 8000;
    const samples = Buffer.alloc(sampleRate * seconds, 128);
    const header = Buffer.alloc(44);
    header.write("RIFF", 0);
    header.writeUInt32LE(36 + samples.length, 4);
    header.write("WAVEfmt ", 8);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20); // PCM
    header.writeUInt16LE(1, 22); // channels
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(sampleRate, 28); // bytes per second
    header.writeUInt16LE(1, 32); // bytes per sample
    header.writeUInt16LE(8, 34); // bits per sample
    header.write("data", 36);
    header.writeUInt32LE(samples.length, 40);
    return Buffer.concat([header, samples]);
}
