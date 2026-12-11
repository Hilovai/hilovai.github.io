import os
import re
import json

categories = ['articles', 'art', 'games', 'others']
base_dir = 'content'
manifest_data = {}

for category in categories:
    folder_path = os.path.join(base_dir, category)
    if not os.path.exists(folder_path): continue
    
    posts = []
    for filename in os.listdir(folder_path):
        if not filename.endswith('.md'): continue
        file_path = os.path.join(folder_path, filename)
        
        with open(file_path, 'r', encoding='utf-8') as f: text = f.read()
            
        title = filename.replace('.md', '')
        date = "未知日期"
        match = re.match(r'^(\d{4}-\d{2}-\d{2})-(.*)\.md$', filename)
        if match:
            date = match.group(1)
            title = match.group(2)
            
        word_count = len(text)
        read_time = max(1, round(word_count / 400))
        
        img_match = re.search(r'!\[.*?\]\((.*?)\)', text)
        img_src = img_match.group(1) if img_match else None
        if img_src and img_src.startswith('../../'): img_src = img_src.replace('../../', '')

        posts.append({
            "title": title,
            "date": date,
            "filename": filename,
            "readTime": read_time,
            "imgSrc": img_src
        })
    
    posts.sort(key=lambda x: x['date'], reverse=True)
    manifest_data[category] = posts

with open('content/manifest.json', 'w', encoding='utf-8') as f:
    json.dump(manifest_data, f, ensure_ascii=False, indent=4)