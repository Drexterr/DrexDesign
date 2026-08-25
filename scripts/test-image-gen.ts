import * as https from 'https';
import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';

export async function fetchOrGenerateImage(prompt: string, outputPath: string): Promise<string> {
  const cleanPrompt = prompt.replace(/[^a-zA-Z0-9 ,.-]/g, ' ').trim();
  const enhancedPrompt = `${cleanPrompt}, professional product photography, 8k resolution, cinematic studio lighting, commercial advertisement, masterpiece, clean background`;
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(enhancedPrompt)}?width=1080&height=1350&nologo=true&model=flux&seed=${Math.floor(Math.random() * 100000)}`;

  console.log(`Fetching dynamic AI image from: ${url}`);

  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(outputPath);
    https.get(url, (response) => {
      if (response.statusCode === 301 || response.statusCode === 302) {
        const redirectUrl = response.headers.location;
        if (!redirectUrl) return reject(new Error('Redirect without location'));
        https.get(redirectUrl, (res2) => {
          res2.pipe(file);
          file.on('finish', () => {
            file.close();
            resolve(outputPath);
          });
        }).on('error', (err) => {
          fs.unlink(outputPath, () => {});
          reject(err);
        });
      } else if (response.statusCode === 200) {
        response.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve(outputPath);
        });
      } else {
        file.close();
        fs.unlink(outputPath, () => {});
        reject(new Error(`Failed with status code: ${response.statusCode}`));
      }
    }).on('error', (err) => {
      file.close();
      fs.unlink(outputPath, () => {});
      reject(err);
    });
  });
}
