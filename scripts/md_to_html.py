#!/usr/bin/env python3
"""
Convert Markdown to clean HTML using Python's markdown library.
Reads markdown from stdin, outputs HTML to stdout.
"""
import sys
import markdown

def convert_markdown_to_html(md_text: str) -> str:
    """Convert markdown text to clean HTML."""
    # Initialize markdown with common extensions
    md = markdown.Markdown(extensions=['extra', 'sane_lists'])
    html = md.convert(md_text)
    return html

if __name__ == "__main__":
    # Read markdown from stdin
    md_input = sys.stdin.read()
    
    # Convert to HTML
    html_output = convert_markdown_to_html(md_input)
    
    # Output HTML to stdout
    print(html_output)
