import pandas as pd
from datetime import datetime

# Check if cwd includes 'development-logs'
# This is to ensure the script works in root folder as well
import os
path_to_log = 'hours.csv'
if 'development-logs' not in os.getcwd():
    path_to_log = os.path.join('development-logs', path_to_log)

hours_log = pd.read_csv(path_to_log)

# Convert 'Date' column to datetime
hours_log['Date'] = pd.to_datetime(hours_log['Date'], format='%d.%m.%Y')

# Start report
title = "Development Hours Report"
print("="*len(title))
print(title)
print("="*len(title))

# Group by 'Name' and sum hours
hours_log['Start'] = pd.to_datetime(hours_log['Start'], format='%H:%M')
hours_log['End'] = pd.to_datetime(hours_log['End'], format='%H:%M')
hours_log['Hours'] = (hours_log['End'] - hours_log['Start']).dt.total_seconds() / 3600
summary = hours_log.groupby('Name')['Hours'].sum().reset_index()
summary = summary.sort_values(by='Hours', ascending=False)
print("\n# Total Hours by Contributor:")
print(summary.to_markdown(index=False).replace(":","-"))

# Group by 'Tag' and sum hours
tag_summary = hours_log.groupby('Tag')['Hours'].sum().reset_index()
tag_summary = tag_summary.sort_values(by='Hours', ascending=False)
print("\n# Total Hours by Tag:")
print(tag_summary.to_markdown(index=False).replace(":","-"))