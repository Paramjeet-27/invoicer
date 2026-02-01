import os
import requests
import zipfile
import io
import shutil

# High-Accuracy Model (1.6GB)
MODEL_URL = "https://alphacephei.com/vosk/models/vosk-model-en-us-0.22.zip"
MODEL_DIR = "model"

def main():
    if os.path.exists(MODEL_DIR):
        print(f"Cleaning up old model folder...")
        try:
            shutil.rmtree(MODEL_DIR)
        except Exception as e:
            print(f"CRITICAL: Could not delete old 'model' folder. Is another app (like Electron or main.py) running? Error: {e}")
            return

    print(f"Downloading HIGH-ACCURACY model (~1.6 GB)...")
    print("This may take 5-10 minutes. Please be patient!")
    
    zip_path = "model_large.zip"
    try:
        # Check if we should download
        download_needed = True
        if os.path.exists(zip_path):
            print("Checking existing ZIP file...")
            try:
                with zipfile.ZipFile(zip_path, 'r') as z:
                    if z.testzip() is None:
                        print("Existing ZIP is valid. Skipping download.")
                        download_needed = False
            except:
                print("Existing ZIP is corrupted. Redownloading...")
                os.remove(zip_path)

        if download_needed:
            with requests.get(MODEL_URL, stream=True) as r:
                r.raise_for_status()
                total_size = int(r.headers.get('content-length', 0))
                downloaded = 0
                with open(zip_path, 'wb') as f:
                    for chunk in r.iter_content(chunk_size=1024*1024): # 1MB chunks
                        f.write(chunk)
                        downloaded += len(chunk)
                        if total_size > 0:
                            done = int(50 * downloaded / total_size)
                            print(f"\rProgress: [{'=' * done}{' ' * (50-done)}] {downloaded//(1024*1024)}MB / {total_size//(1024*1024)}MB", end='')
                print("\nDownload complete.")

        print("Extracting heavy model... this takes a moment.")
        extracted_name = "vosk-model-en-us-0.22"
        
        # If the folder already exists (from a previous failed run), delete it
        if os.path.exists(extracted_name):
            try:
                shutil.rmtree(extracted_name)
            except:
                pass # Will try to overwrite in extractall if rmtree fails

        with zipfile.ZipFile(zip_path, 'r') as z:
            z.extractall(".")
        
        print("Finalizing folders...")
        # Sometimes Windows locks files during extraction (antivirus/indexers)
        # We will try to move it with a few retries
        import time
        max_retries = 5
        for i in range(max_retries):
            try:
                if os.path.exists(extracted_name):
                    # Use move or rename
                    shutil.move(extracted_name, MODEL_DIR)
                break
            except Exception as e:
                if i < max_retries - 1:
                    print(f"  Folder locked by another process. Retrying in 2s... ({i+1}/{max_retries})")
                    time.sleep(2)
                else:
                    raise e
        
        # Cleanup zip file
        if os.path.exists(zip_path):
            os.remove(zip_path)

        print("\nSUCCESS: Model ready. You now have the 'Big Brain' installed!")
        
    except Exception as e:
        print(f"\nCRITICAL: {e}")
        print("-" * 50)
        print("IS THE APP STILL RUNNING?")
        print("1. Close the Electron App UI entirely.")
        print("2. Check Task Manager for 'python.exe' and 'electron.exe' - End them.")
        print("3. Try running this script one last time.")
        print("-" * 50)

if __name__ == "__main__":
    main()
