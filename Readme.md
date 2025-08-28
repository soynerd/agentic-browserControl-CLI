# Browser Automation Agent

This project utilizes an AI-powered agent to automate web browser tasks based on natural language instructions. You can provide a task directly in the code or as a command-line argument, and the agent will control a browser to accomplish it, providing status updates and taking screenshots along the way.

## Features

- **Natural Language Control**: Instruct the browser using plain English commands.
- **Flexible Input**: Provide tasks either via the command line or by modifying a variable in the `agents.js` file.
- **Automated Browser Actions**: The agent can navigate to websites, interact with elements, scroll, and more.
  -- **Visual Feedback**: Automatically saves screenshots of its actions to the `screenshot/` folder for easy debugging and verification. Few sample are present in screenshot folder.
- **Real-time Logging**: The agent reports its current action, status, and a final summary directly in the console.

## Project Structure

```
.
├── screenshot/         # Directory where all action screenshots are saved.
├── .env                # Environment variables file (e.g., API keys).
├── agents.js           # The main script containing the agent logic.
├── bun.lockb           # Bun lockfile for dependency management.
├── package.json        # Project metadata and npm dependencies.
└── prompts.txt         # A file with examples of effective prompts.
```

## Prerequisites

Before you begin, ensure you have the following installed:

- [Node.js](https://nodejs.org/) (v20.x or later recommended)
- [Bun](https://bun.sh/) (Optional, if you prefer to use Bun for package management) or npm (comes with Node.js)
- An OpenAI API Key

## Setup and Installation

1.  **Clone the Repository**

    ```bash
    git clone <your-repository-url>
    cd <your-repository-name>
    ```

2.  **Install Dependencies**
    You can use either `npm` or `bun`.

    ```bash
    # Using npm
    npm install

    # Or using Bun
    bun install
    ```

3.  **Set Up Environment Variables**
    Create a `.env` file in the root of the project by copying the example.
    ```bash
    cp .env.example .env
    ```
    Open the `.env` file and add your OpenAI API key:
    ```
    OPENAI_API_KEY="sk-..."
    ```

## How to Use

You can run the browser agent in two primary ways:

### Method 1: From the Command Line (Recommended)

Pass the task description as a single argument to the script. **Remember to wrap your prompt in double quotes (`"`)** to ensure it's treated as a single piece of input.

**Syntax:**

```bash
node agents.js "Your detailed task description here"
```

**Example:**

```bash
node agents.js "Go to the GitHub homepage, find the search bar, type 'openai/agents-js', and press Enter."
```

### Method 2: Modify the `agents.js` File

If you prefer, you can directly edit the `agents.js` file to set your task.

1.  Open `agents.js` in your code editor.
2.  Locate the `task` variable near the top of the file.
3.  Replace the default value with your desired prompt.

```javascript
// agents.js

// ... other code
const task =
  "Go to youtube.com, search for 'latest tech news', and click on the first video.";
// ... rest of the script
```

4.  Run the script without any arguments:
    ```bash
    node agents.js
    ```

## Writing Effective Prompts

The quality of your prompt directly impacts the agent's success. Here are some tips for writing effective tasks:

- **Be Specific and Clear**: Instead of "Search for news," use "Go to google.com and search for 'latest AI developments'."
- **Provide URLs**: When possible, include the full URL (e.g., `https://github.com`) to avoid ambiguity.
- **Break Down Complex Tasks**: For multi-step processes, clearly state the sequence of actions. For example, "First, navigate to website.com, then click the 'Login' button, and finally enter 'username' into the user field."
- **Refer to On-Screen Elements**: Use the text or labels of buttons, links, and input fields you want the agent to interact with (e.g., "Click the button with the text 'Submit'").

See `prompts.txt` for more examples of well-structured commands.

## Output

While the script is running, you can expect:

1.  **Console Logs**: The agent will print its current state, the action it's performing, and any challenges it encounters.
2.  **Screenshots**: The `screenshot/` folder will be populated with images named `screenshot_0.png`, `screenshot_1.png`, etc., showing the state of the browser at various steps.
3.  **Final Summary**: Once the task is complete (or if it fails), a final message will be displayed in the console summarizing the outcome.

## Troubleshooting

- **`UserError: Unsupported item "Go"`**: This common error happens when you don't wrap your command-line prompt in quotes. The system interprets "Go" as the only input.
  - **Solution**: Make sure your prompt is enclosed in double quotes: `node agents.js "Go to youtube..."`
