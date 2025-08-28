import "dotenv/config";
import { Agent, tool, run, Runner } from "@openai/agents";
import { chromium } from "playwright";
import OpenAI from "openai";
import { z } from "zod";
import fs from "fs";

//open ai
const client = new OpenAI();

const controlAgentPrompt = `
You are an agent whos work is to control the browser with the help of available tools. 
  Ex: google search superman, So you have to use open new tab and have a screenshot with screenshot tool,
  and get the selectors deatils from the analyzePage tool itself, 
  then you have to click on searchbar using selector with best tool you can think of and type text 'superman' with type tool
  and then click on search button or press enter with pressEnter tool 
  and take screenshot of final page and return what you observed. 
  Whenever you click on any element take screenshot and see if you clicked on correct element, if not then analyze the page again to click on correct element.
  Do not ask user for any information or feedback you are fully autonomous and by yourself.
`;

const agentTask =
  process.argv[2] ||
  `
Go to google search site and search for sumperman vs batman and take final page screenshot.
`;

// brower intialization
const browser = await chromium.launch({
  headless: false,
});
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
});
const page = await context.newPage();

// Tools :
// open Tab tool
const openTab = tool({
  name: "Open Tab",
  description: "opens a new tab in the browser",
  parameters: z.object({
    url: z.string().describe("on which url you want to go."),
  }),

  async execute({ url }) {
    console.log("Opening new tab for url:", url);

    await page.goto(url, { delay: 300 });
    return `Opened ${url}`;
  },
});

// take screenshot tool
const takeScreenshot = tool({
  name: "Take Screenshot",
  description:
    "Takes a screenshot of the current page and evaluate for selectors",
  parameters: z.object({
    fileName: z.string().describe("name of the file to save the screenshot"),
  }),

  async execute({ fileName }) {
    const filePath = "./screenshot/" + fileName;

    // Save screenshot to disk
    const ss = await page.screenshot({ path: filePath });
    console.log("Screenshot taken and saved as:", filePath);

    // Upload screenshot to OpenAI Files API
    const upload = await client.files.create({
      file: fs.createReadStream(filePath),
      purpose: "vision",
    });

    // Return file_id instead of giant base64
    return {
      type: "computer_screenshot",
      image_url: { file_id: upload.id },
    };
  },
});

// analyze page tool -> to get interactive elements on the page.
const analyzePage = tool({
  name: "analyzePage",
  description:
    "Evaluates the current page and returns a JSON array of all interactive elements (links, buttons, inputs).",
  parameters: z.object({}),
  async execute() {
    try {
      const elements = await page.evaluate(() => {
        const interactiveElements = Array.from(
          document.querySelectorAll(
            'a, button, input, [role="button"], [role="link"]'
          )
        );

        return interactiveElements.map((el, index) => {
          let selector = "";
          if (el.id) {
            selector = `#${el.id}`;
          } else if (el.getAttribute("data-testid")) {
            selector = `[data-testid="${el.getAttribute("data-testid")}"]`;
          } else if (el.getAttribute("name")) {
            selector = `${el.tagName.toLowerCase()}[name="${el.getAttribute(
              "name"
            )}"]`;
          } else {
            selector = `${el.tagName.toLowerCase()}:has-text("${el.innerText
              .trim()
              .substring(0, 50)}")`;
          }

          return {
            element_id: index + 1,
            tag: el.tagName,
            text:
              el.innerText || el.getAttribute("aria-label") || el.value || "",
            selector: selector,
          };
        });
      });

      if (!elements || elements.length === 0) {
        return { error: "No interactive elements were found on the page." };
      }
      return elements;
    } catch (error) {
      console.error("Error in analyzePage tool:", error);
      // instead of returning undefined, returning message
      return {
        error: "Failed to evaluate the page.",
        details: error.message,
      };
    }
  },
});

// i am not using co-ordinate based clicking as its hard for llm with vision tool which is not maintained by openai.
// therefore the single and double click are not used by the llm.
// single click tool
const singleClick = tool({
  name: "Single Click",
  description: "Performs a single click at x, y coordinates",
  parameters: z.object({
    x: z.number().describe("x coordinate"),
    y: z.number().describe("y coordinate"),
  }),
  async execute({ x, y }) {
    await page.mouse.click(x, y);
    return `Clicked at (${x}, ${y}) Successfully`;
  },
});

// double click tool
const doubleClick = tool({
  name: "Double Click",
  description: "Performs a double click at x, y coordinates",
  parameters: z.object({
    x: z.number().describe("x coordinate"),
    y: z.number().describe("y coordinate"),
  }),
  async execute({ x, y }) {
    await page.mouse.dblclick(x, y);
    return `Double Clicked at (${x}, ${y}) Successfully`;
  },
});

// click tool -> use selctor to click
const clickTool = tool({
  name: "Click",
  description: "Clicks on an element specified by a selector",
  parameters: z.object({
    selector: z
      .string()
      .describe(
        "CSS selector of the element to click; Ex: textarea[name='q'] -> google input box"
      ),
  }),
  async execute({ selector }) {
    await page.click(selector);
    return `Clicked on element with selector: ${selector} Successfully`;
  },
});

// scroll tool
const scroll = tool({
  name: "Scroll",
  description: "Scrolls the page by a certain amount",
  parameters: z.object({
    x: z.number().describe("horizontal scroll amount"),
    y: z.number().describe("vertical scroll amount"),
  }),
  async execute({ x, y }) {
    await page.mouse.wheel(x, y);
    return `Scrolled by (${x}, ${y}) Successfully`;
  },
});

// locate and click tool -> click with help of locator ( element )
const locateAndClick = tool({
  name: "Locate and Click",
  description: "Locates an element and clicks on it ",
  parameters: z.object({
    element: z.string().describe("Ex: 'button:has-text('Login')' "),
  }),
  async execute({ element }) {
    await page.locator(element).click();
    return `Located and clicked on element: ${element} Successfully`;
  },
});

// type tool
const type = tool({
  name: "Type",
  description: "Types text at the current clicked position",
  parameters: z.object({
    text: z.string().describe("text to type"),
  }),
  async execute({ text }) {
    await page.keyboard.type(text);
    return `Typed text: ${text} Successfully`;
  },
});

// press enter tool
const pressEnter = tool({
  name: "Press Enter",
  description: "Presses the Enter key",
  parameters: z.object({}),
  async execute() {
    await page.keyboard.press("Enter");
    return `Pressed Enter Successfully`;
  },
});

// close browser tool
const closeBrowser = tool({
  name: "Close Browser",
  description: "Closes the browser",
  parameters: z.object({}),

  async execute() {
    await browser.close();
    return "Browser closed";
  },
});

const browerserControl = new Agent({
  name: "Control Browser",
  instructions: controlAgentPrompt,
  model: "gpt-4.1",
  tools: [
    openTab,
    analyzePage,
    takeScreenshot,
    clickTool,
    locateAndClick,
    scroll,
    closeBrowser,
    type,
    pressEnter,
  ],
});

const res = await run(browerserControl, agentTask, { maxTurns: 30 });
//console.log("histry:: ", res.history);
//console.log("last Agent ", res.lastAgent);
console.log("finalllly:: ", res.finalOutput);
