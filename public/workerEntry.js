import { job } from "./toolJobs.js";

self.onmessage = async event => {
    try {
        self.postMessage({ value: await job(event.data) });
    } catch (error) {
        self.postMessage({ error: String(error.message || error).slice(0, 360) });
    }
};
