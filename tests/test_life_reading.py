
from agent.openrouter_agent import run_agent

command = """
I want to understand my future career and education.

My birth details:

Date: 25 September 2015
Time: 13:29:13
Place: Bangalore
Latitude: 12.972
Longitude: 77.594
Timezone: 5.5

Please:

1. Calculate my birth chart.
2. Examine the traditional astrological factors
   related to my education and career.
3. Calculate my Vimshottari Dasha.
4. Examine relevant planetary movements.
5. Interpret the findings together.

Explain what these traditional interpretations
may mean for my education and future career.

Use simple English.
Don't show planetary degrees or technical tables.
Don't invent predictions.
"""

result = run_agent(command)

print("\n" + "=" * 60)
print("JYOTIPATH AI — YOUR LIFE READING")
print("=" * 60)

print(result["answer"])

print("\nCALCULATIONS USED:")

for item in result["tools_executed"]:
    print(item)
