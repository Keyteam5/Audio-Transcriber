#!/usr/bin/env python3
"""
Convert Markdown to clean HTML using Python's markdown library.
Reads markdown from stdin, outputs HTML to stdout.
"""
import sys
import re
import markdown

def preprocess_markdown(md_text: str) -> str:
    """Preprocess markdown to ensure proper list formatting."""
    lines = md_text.split('\n')
    result = []
    
    for i, line in enumerate(lines):
        # Check if current line is a list item (starts with *, -, or number.)
        is_list_item = bool(re.match(r'^[\s]*[\*\-\+]\s', line) or re.match(r'^[\s]*\d+\.\s', line))
        
        # Check if previous line exists and is not empty/blank and not a list item
        if i > 0 and is_list_item:
            prev_line = lines[i - 1].strip()
            prev_is_list = bool(re.match(r'^[\*\-\+]\s', prev_line) or re.match(r'^\d+\.\s', prev_line))
            
            # Insert blank line before list if previous line has content but isn't a list item
            if prev_line and not prev_is_list:
                result.append('')
        
        result.append(line)
    
    return '\n'.join(result)

def convert_markdown_to_html(md_text: str) -> str:
    """Convert markdown text to clean HTML."""
    # Preprocess to fix list formatting issues
    processed_text = preprocess_markdown(md_text)
    
    # Initialize markdown with extensions
    md = markdown.Markdown(extensions=['extra'])
    html = md.convert(processed_text)
    return html

if __name__ == "__main__":
    # Read markdown from stdin
    md_input = sys.stdin.read()
    
    # Convert to HTML
    html_output = convert_markdown_to_html(md_input)
    
    # Output HTML to stdout
    print(html_output)
