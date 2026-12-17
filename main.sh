#!/usr/bin/env node

const OPTIONS = {
  HELP: ['h', 'help'],
  REGISTER: ['r', 'register']
}

/**
 * Display usage information
 */
const showHelp = () => {
  const help = `
    Usage: auth [OPTIONS] <input>

    Setup your application for seamless authentication.

    Options:
    -h, --help              Show help message
    -r, --register          Register your application

    Examples:
    auth -r 'Application Name' 'associated email'
  `;
  console.log(help.trim());
}

/**
 * Validate parsed options
 */
function validate(parsed) {
  const errors = [];
  const { options, positional } = parsed;

  // Check for required arguments
  if (Object.keys(options).length === 0) {
    errors.push('Error: No option provided');
  } else if (Object.keys(options).length > 1) {
    errors.push('Error: Too many options provided, only one supported')
  } else if (!Object.values(OPTIONS).flat().includes(Object.keys(options)?.[0])) {
    const option = Object.keys(options)[0]
    const isShortHand = option.length === 1
    errors.push(`Error: Invalid option ${isShortHand ? '-' : '--'}${option}`)
  } else if(OPTIONS.REGISTER.includes(Object.keys(parsed.options)?.[0]) && (positional.length === 0 || !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/i.test(positional[0]))) {
    errors.push(`Error: ${positional[0]} is not a valid email`)
  }

  return errors;
}

/**
 * Parse command-line arguments into a structured object
 * @param {string[]} args - Raw arguments from process.argv.slice(2)
 * @returns {{options: Object, positional: string[], errors: string[]}}
 */
const parseArgs = (args) => {
  const result = {
    options: {},
    positional: [],
    errors: []
  };

  let i = 0;
  let endOfOptions = false;

  while (i < args.length) {
    const arg = args[i];

    // Handle end-of-options marker
    if (arg === '--' && !endOfOptions) {
      endOfOptions = true;
      i++;
      continue;
    }

    // After --, everything is positional
    if (endOfOptions || !arg.startsWith('-')) {
      result.positional.push(arg);
      i++;
      continue;
    }

    // Long option with equals: --key=value
    if (arg.startsWith('--') && arg.includes('=')) {
      const [key, ...valueParts] = arg.slice(2).split('=');
      result.options[key] = valueParts.join('='); // Handle values with = in them
      i++;
      continue;
    }

    // Long option: --key or --key value
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const nextArg = args[i + 1];

      // Boolean flag if next arg is missing or is another option
      if (!nextArg || nextArg.startsWith('-')) {
        result.options[key] = true;
        i++;
      } else {
        result.options[key] = nextArg;
        i += 2;
      }
      continue;
    }

    // Short option(s): -a or -abc or -o value
    if (arg.startsWith('-')) {
      const flags = arg.slice(1);

      // Handle combined short flags: -abc means -a -b -c
      if (flags.length > 1 && !args[i + 1]?.startsWith('-')) {
        // Check if last flag might take a value
        const lastFlag = flags[flags.length - 1];
        const nextArg = args[i + 1];

        // If next arg exists and doesn't start with -, last flag gets value
        if (nextArg && !nextArg.startsWith('-')) {
          // Set all but last as boolean
          for (let j = 0; j < flags.length - 1; j++) {
            result.options[flags[j]] = true;
          }
          result.options[lastFlag] = nextArg;
          i += 2;
        } else {
          // All flags are boolean
          for (const flag of flags) {
            result.options[flag] = true;
          }
          i++;
        }
      } else {
        // Single short flag
        const flag = flags[0];
        const nextArg = args[i + 1];

        if (!nextArg || nextArg.startsWith('-')) {
          result.options[flag] = true;
          i++;
        } else {
          result.options[flag] = nextArg;
          i += 2;
        }
      }
      continue;
    }

    i++;
  }

  return result;
}

/**
 * Main CLI entry point
 */
async function main() {
  const parsed = parseArgs(process.argv.slice(2));

  // Handle help flag first
  if (OPTIONS.HELP.includes(Object.keys(parsed.options)?.[0])) {
    showHelp();
    process.exit(0);
  }

  // Validate arguments
  const errors = validate(parsed);
  if (errors.length > 0) {
    errors.forEach(err => console.error(err));
    console.error('\nUse --help for usage information');
    process.exit(1);
  }

  try {
    // Register application
    if (OPTIONS.REGISTER.includes(Object.keys(parsed.options)?.[0])) {
      const res = await fetch('http://localhost:8000/register', {
        method: 'post',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: Object.values(parsed.options)[0],
          email: parsed.positional[0]
        })
      })
      const data = await res.json()
      
      if(!res.ok) throw data.error

      console.log(`
        App registered successfully
        id: ${data.id}
        email: ${parsed.positional}
        copy and keep the id, it will be used for making requests
        this message will not be displayed again.
      `)
      process.exit(0);
    }

    process.exit(0);

  } catch (error) {
    console.error(`Fatal error: ${error.message}`);
    process.exit(2);
  }
}

main()