import csv
import random
import os

input_file = r'c:\desktop_apps\invoicer\dataCSVs\products.csv'
output_file = r'c:\desktop_apps\invoicer\dataCSVs\products_with_prices.csv'

with open(input_file, mode='r', newline='', encoding='utf-8') as infile:
    reader = csv.DictReader(infile)
    fieldnames = reader.fieldnames + ['price']
    
    rows = []
    for row in reader:
        category = row.get('Category', '').strip().lower()
        if 'non chemical' in category:
            price = round(random.uniform(80, 200), 2)
        elif 'chemical' in category:
            price = round(random.uniform(50, 120), 2)
        else:
            price = round(random.uniform(50, 200), 2) # Fallback
            
        row['price'] = price
        rows.append(row)

with open(output_file, mode='w', newline='', encoding='utf-8') as outfile:
    writer = csv.DictWriter(outfile, fieldnames=fieldnames)
    writer.writeheader()
    writer.writerows(rows)

# Replace original with updated
os.remove(input_file)
os.rename(output_file, input_file)

print(f"Updated {len(rows)} products with random prices.")
