import PyPDF2
import os

pdf_files = [
    r"c:\desktop_apps\invoicer\samplePDFs\26_Flyover Resorts_10-05-2023.pdf",
    r"c:\desktop_apps\invoicer\samplePDFs\15_Chai Minati_10-05-2023.pdf"
]

for pdf_path in pdf_files:
    try:
        with open(pdf_path, 'rb') as file:
            reader = PyPDF2.PdfReader(file)
            print(f"\n{'='*80}")
            print(f"PDF: {os.path.basename(pdf_path)}")
            print(f"{'='*80}")
            print(f"Pages: {len(reader.pages)}\n")
            
            # Extract all text from all pages
            full_text = ""
            for i, page in enumerate(reader.pages):
                page_text = page.extract_text()
                full_text += page_text
                print(f"--- Page {i+1} ---")
                print(page_text)
                print()
            
            # Try to extract metadata
            if reader.metadata:
                print("\n--- Metadata ---")
                for key, value in reader.metadata.items():
                    print(f"{key}: {value}")
                    
    except Exception as e:
        print(f"Error reading {pdf_path}: {e}")

print("\n" + "="*80)
print("Analysis Complete")
print("="*80)
