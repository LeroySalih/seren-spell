#!/bin/bash

# Create audio directory if it doesn't exist
mkdir -p audio

# Read words.json and iterate through each word
# Using python3 to parse JSON because jq might not be installed
python3 -c "import json; print('\n'.join([w['word'] for w in json.load(open('words.json'))]))" | while read word; do
    echo "Generating audio for: $word"
    # Use 'say' command to generate audio file
    # -v Samantha: Using a clear, standard voice (or default if Samantha not found, usually default is fine)
    # Actually, let's just use default voice for simplicity, or specify 'Samantha' if we want consistency.
    # 'Samantha' is a common high-quality US English voice on macOS.
    say -v Samantha -o "audio/$word.m4a" "$word"
done

echo "Audio generation complete!"
