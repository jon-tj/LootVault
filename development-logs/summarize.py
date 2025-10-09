import pandas as pd
from datetime import datetime
import os

# Check if cwd includes 'development-logs'
path_to_log = 'hours.csv'
if 'development-logs' not in os.getcwd():
    path_to_log = os.path.join('development-logs', path_to_log)

hours_log = pd.read_csv(path_to_log)

# Convert 'Date' column to datetime
hours_log['Date'] = pd.to_datetime(hours_log['Date'], format='%d.%m.%Y')

# Convert 'Start' and 'End' times to datetime and calculate hours
hours_log['Start'] = pd.to_datetime(hours_log['Start'], format='%H:%M')
hours_log['End'] = pd.to_datetime(hours_log['End'], format='%H:%M')
hours_log['Hours'] = (hours_log['End'] - hours_log['Start']).dt.total_seconds() / 3600

# Summarize hours by contributor
summary = hours_log.groupby('Name')['Hours'].sum().reset_index()
summary = summary.sort_values(by='Hours', ascending=False)

# Summarize hours by tag
tag_summary = hours_log.groupby('Tag')['Hours'].sum().reset_index()
tag_summary = tag_summary.sort_values(by='Hours', ascending=False)

# Projected final hours calculation
project_start = datetime(2025, 9, 11)
project_end = datetime(2025, 11, 15)
last_log_day = hours_log['Date'].max()

days_passed = (last_log_day - project_start).days + 1  # include start day
total_days = (project_end - project_start).days + 1

# Estimate final hours per author
summary['Hours per day'] = summary['Hours'] / days_passed
summary['Estimated final hours'] = summary['Hours per day'] * total_days

# Report
title = "Development Hours Report"
print("="*len(title))
print(title)
print("="*len(title))

print("\n# Total Hours by Contributor:")
print(summary.to_markdown(index=False).replace(":","-"))

print("\n# Total Hours by Tag:")
print(tag_summary.to_markdown(index=False).replace(":","-"))
