/** Nothing has moved for this many seconds: the connection is gone, even if the phone hasn't noticed. */
const STUCK = 30;

/** One try: brain's answer (200 = it has the file), 0 when the line was cut, 408 when it hung. fetch can't say how much has gone up, this can. */
function post(url: string, file: Blob, onProgress?: (percent: number) => void): Promise<number> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    let still = 0;
    // ticks, not the clock: while the customer is in another app both this and the upload stand still
    const timer = window.setInterval(() => { if (++still > STUCK) xhr.abort(); }, 1000);
    xhr.upload.onprogress = (e) => {
      still = 0;
      onProgress?.(Math.round((100 * e.loaded) / e.total));
    };
    xhr.onabort = () => resolve(408);
    xhr.onloadend = () => {
      window.clearInterval(timer);
      resolve(xhr.status);
    };
    xhr.open('POST', url);
    xhr.send(file);
  });
}

/** Send a file as it is. Cut off, it goes once more (a phone moving from wifi to 4G drops what it was sending); stuck, the
 *  customer has waited long enough. */
export async function uploadFile(url: string, file: Blob, onProgress?: (percent: number) => void): Promise<boolean> {
  let status = await post(url, file, onProgress);
  if (!status || status >= 500) {
    await new Promise((resolve) => { window.setTimeout(resolve, 2000); });
    status = await post(url, file, onProgress);
  }
  return status === 200;
}
