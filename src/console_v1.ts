import { useConfig } from "@stores/ConfigStore/index";
import { isDev } from "@functions/core/isDev";

console.info(`
███████████  ████                     █████                █████
▒▒███▒▒▒▒▒███▒▒███                    ▒▒███                ▒▒███
 ▒███    ▒███ ▒███   ██████    ██████  ▒███ █████  ██████  ███████
 ▒██████████  ▒███  ▒▒▒▒▒███  ███▒▒███ ▒███▒▒███  ███▒▒███▒▒▒███▒
 ▒███▒▒▒▒▒███ ▒███   ███████ ▒███ ▒▒▒  ▒██████▒  ▒███████   ▒███
 ▒███    ▒███ ▒███  ███▒▒███ ▒███  ███ ▒███▒▒███ ▒███▒▒▒    ▒███ ███
 ███████████  █████▒▒████████▒▒██████  ████ █████▒▒██████   ▒▒█████
▒▒▒▒▒▒▒▒▒▒▒  ▒▒▒▒▒  ▒▒▒▒▒▒▒▒  ▒▒▒▒▒▒  ▒▒▒▒ ▒▒▒▒▒  ▒▒▒▒▒▒     ▒▒▒▒▒
`);

console.info("%cWelcome to the console! Feel free to look around, but please don't paste anything here unless you know what you're doing.", "font-size: 2em; font-weight: bold;");
console.info("%cThis server is running Blacket which is open source and available at https://gitlab.com/groups/blacket.org", "font-size: 1.5em; font-weight: bold;");

const unsubscribeConfig = useConfig.subscribe(({ config }) => {
    if (!config) return;

    console.info(`[Blacket] Running Blacket v${config.version}`);

    unsubscribeConfig();
});

if (isDev()) {
    console.info("[Blacket] You are running in development mode, this is not recommended for production use.");
    console.info("[Blacket] You can disable this message by changing the mode in the .env file to production.");
}
