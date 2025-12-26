import { Web3Auth, AUTH_CONNECTION, WEB3AUTH_NETWORK, WALLET_CONNECTORS } from "@web3auth/modal";
import type { IProvider } from "@web3auth/modal";
import { NAICS_CODES } from "./naics-codes";
import type { 
  CompanyApplicationData, 
  BalanceResult, 
  SignedMessageResult, 
  TransactionResult,
  ApiResponse
} from "./types";

const clientId = import.meta.env.VITE_WEB3AUTH_CLIENT_ID || "BCrbSgXYBVAtstNLlVu4PcvoIf52oYjHwk6-j4gqu8Qfsv6ZotKyeI0qxzYqTKCInMs1ek4OTLvHjXW7TQNyiS8";

function populateNaicsCodes(): void {
  const datalist = document.getElementById("naics-codes") as HTMLDataListElement | null;
  if (datalist) {
    NAICS_CODES.forEach(item => {
      const option = document.createElement("option");
      option.value = item.code;
      option.textContent = `${item.code} - ${item.desc}`;
      datalist.appendChild(option);
    });
  }
}

let web3auth: Web3Auth | null = null;
let provider: IProvider | null = null;
let currentPhoneNumber = "";
let currentEmail = "";
let isInitialized = false;

async function initWeb3Auth(): Promise<void> {
  try {
    web3auth = new Web3Auth({
      clientId,
      web3AuthNetwork: WEB3AUTH_NETWORK.SAPPHIRE_MAINNET,
      uiConfig: {
        appName: "Web3 Authentication",
        mode: "light",
        logoLight: "https://web3auth.io/images/web3authlog.png",
        logoDark: "https://web3auth.io/images/web3authlogodark.png",
        defaultLanguage: "en",
        theme: {
          primary: "#4F46E5",
        },
        loginMethodsOrder: ["sms_passwordless", "email_passwordless"],
        primaryButton: "socialLogin",
      },
    });

    await web3auth.init();
    isInitialized = true;
    
    console.log("Web3Auth initialized successfully");
    console.log("Status:", web3auth.status);
    console.log("Connected:", web3auth.connected);

    if (web3auth.connected) {
      await handleLoginSuccess();
    }
  } catch (error) {
    console.error("Web3Auth init error:", error);
    showError("Failed to initialize. Please refresh the page.");
  }
}

function showStep(stepId: string): void {
  document.querySelectorAll(".step").forEach((step) => {
    step.classList.remove("active");
  });
  const targetStep = document.getElementById(stepId);
  if (targetStep) {
    targetStep.classList.add("active");
  }
  hideError();
}

function showError(message: string): void {
  const errorEl = document.getElementById("error-message");
  if (errorEl) {
    errorEl.textContent = message;
    errorEl.classList.add("show");
  }
}

function hideError(): void {
  const errorEl = document.getElementById("error-message");
  if (errorEl) {
    errorEl.classList.remove("show");
  }
}

function setLoading(buttonId: string, loading: boolean): void {
  const btn = document.getElementById(buttonId) as HTMLButtonElement | null;
  if (btn) {
    if (loading) {
      btn.classList.add("loading");
      btn.disabled = true;
    } else {
      btn.classList.remove("loading");
      btn.disabled = false;
    }
  }
}

async function sendSmsCode(): Promise<void> {
  const countryCodeEl = document.getElementById("country-code") as HTMLSelectElement | null;
  const phoneInputEl = document.getElementById("phone-input") as HTMLInputElement | null;
  
  if (!countryCodeEl || !phoneInputEl) return;
  
  const countryCode = countryCodeEl.value;
  const phoneInput = phoneInputEl.value.replace(/[\s\-\(\)]/g, "");
  
  if (!phoneInput || phoneInput.length < 8) {
    showError("Please enter a valid phone number");
    return;
  }

  if (!isInitialized || !web3auth) {
    showError("Please wait for initialization to complete");
    return;
  }

  currentPhoneNumber = countryCode + "-" + phoneInput;
  setLoading("btn-send-sms", true);

  try {
    console.log("Attempting SMS login with:", currentPhoneNumber);
    console.log("Web3Auth status before connect:", web3auth.status);
    
    await web3auth.connectTo(WALLET_CONNECTORS.AUTH, {
      authConnection: AUTH_CONNECTION.SMS_PASSWORDLESS,
      loginHint: currentPhoneNumber,
    });
    
    if (web3auth.connected) {
      await handleLoginSuccess();
    }
  } catch (error) {
    console.error("SMS login error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    if (errorMessage.includes("User closed")) {
      setLoading("btn-send-sms", false);
      return;
    }
    showError(errorMessage || "Failed to authenticate. Please try again.");
    setLoading("btn-send-sms", false);
  }
}

async function sendEmailCode(): Promise<void> {
  const emailInputEl = document.getElementById("email-input") as HTMLInputElement | null;
  
  if (!emailInputEl) return;
  
  const emailInput = emailInputEl.value.trim();
  
  if (!emailInput || !isValidEmail(emailInput)) {
    showError("Please enter a valid email address");
    return;
  }

  if (!isInitialized || !web3auth) {
    showError("Please wait for initialization to complete");
    return;
  }

  currentEmail = emailInput;
  setLoading("btn-send-email", true);

  try {
    console.log("Attempting Email login with:", currentEmail);
    console.log("Web3Auth status before connect:", web3auth.status);
    
    await web3auth.connectTo(WALLET_CONNECTORS.AUTH, {
      authConnection: AUTH_CONNECTION.EMAIL_PASSWORDLESS,
      loginHint: currentEmail,
    });
    
    if (web3auth.connected) {
      await handleLoginSuccess();
    }
  } catch (error) {
    console.error("Email login error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    if (errorMessage.includes("User closed")) {
      setLoading("btn-send-email", false);
      return;
    }
    showError(errorMessage || "Failed to authenticate. Please try again.");
    setLoading("btn-send-email", false);
  }
}

function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

async function handleLoginSuccess(): Promise<void> {
  try {
    if (web3auth) {
      provider = web3auth.provider;
    }
    showStep("step-complete");
  } catch (error) {
    console.error("Login success handler error:", error);
    showStep("step-complete");
  }
}

function showResult(title: string, content: unknown): void {
  const panel = document.getElementById("result-panel");
  const titleEl = document.getElementById("result-title");
  const contentEl = document.getElementById("result-content");
  
  if (panel && titleEl && contentEl) {
    titleEl.textContent = title;
    contentEl.textContent = typeof content === "object" ? JSON.stringify(content, null, 2) : String(content);
    panel.classList.add("show");
  }
}

function hideResult(): void {
  const panel = document.getElementById("result-panel");
  if (panel) {
    panel.classList.remove("show");
  }
}

async function getUserInfo(): Promise<void> {
  setLoading("btn-get-user-info", true);
  try {
    if (!web3auth) {
      throw new Error("Web3Auth not initialized");
    }
    const user = await web3auth.getUserInfo();
    showResult("User Info", user);
  } catch (error) {
    console.error("Get user info error:", error);
    const errorMessage = error instanceof Error ? error.message : "Failed to get user info";
    showResult("Error", errorMessage);
  }
  setLoading("btn-get-user-info", false);
}

async function getAccounts(): Promise<void> {
  setLoading("btn-get-accounts", true);
  try {
    if (!provider) {
      throw new Error("Provider not available");
    }
    const accounts = await provider.request({ method: "eth_accounts" }) as string[];
    showResult("Accounts", accounts);
  } catch (error) {
    console.error("Get accounts error:", error);
    const errorMessage = error instanceof Error ? error.message : "Failed to get accounts";
    showResult("Error", errorMessage);
  }
  setLoading("btn-get-accounts", false);
}

async function getBalance(): Promise<void> {
  setLoading("btn-get-balance", true);
  try {
    if (!provider) {
      throw new Error("Provider not available");
    }
    const accounts = await provider.request({ method: "eth_accounts" }) as string[];
    if (!accounts || accounts.length === 0) {
      throw new Error("No accounts found");
    }
    const balance = await provider.request({
      method: "eth_getBalance",
      params: [accounts[0], "latest"],
    }) as string;
    const balanceInWei = parseInt(balance || "0", 16);
    const balanceInEth = balanceInWei / 1e18;
    const result: BalanceResult = {
      address: accounts[0],
      balanceWei: balanceInWei.toString(),
      balanceEth: balanceInEth.toFixed(6) + " ETH"
    };
    showResult("Balance", result);
  } catch (error) {
    console.error("Get balance error:", error);
    const errorMessage = error instanceof Error ? error.message : "Failed to get balance";
    showResult("Error", errorMessage);
  }
  setLoading("btn-get-balance", false);
}

async function signMessage(): Promise<void> {
  setLoading("btn-sign-message", true);
  try {
    if (!provider) {
      throw new Error("Provider not available");
    }
    const accounts = await provider.request({ method: "eth_accounts" }) as string[];
    if (!accounts || accounts.length === 0) {
      throw new Error("No accounts found");
    }
    const message = "Hello Web3Auth! " + new Date().toISOString();
    const msgHex = "0x" + Array.from(new TextEncoder().encode(message)).map(b => b.toString(16).padStart(2, "0")).join("");
    const signature = await provider.request({
      method: "personal_sign",
      params: [msgHex, accounts[0]],
    }) as string;
    const result: SignedMessageResult = {
      message: message,
      signature: signature || ""
    };
    showResult("Signed Message", result);
  } catch (error) {
    console.error("Sign message error:", error);
    const errorMessage = error instanceof Error ? error.message : "Failed to sign message";
    showResult("Error", errorMessage);
  }
  setLoading("btn-sign-message", false);
}

async function sendTransaction(): Promise<void> {
  setLoading("btn-send-transaction", true);
  try {
    if (!provider) {
      throw new Error("Provider not available");
    }
    const accounts = await provider.request({ method: "eth_accounts" }) as string[];
    if (!accounts || accounts.length === 0) {
      throw new Error("No accounts found");
    }
    const txHash = await provider.request({
      method: "eth_sendTransaction",
      params: [{
        from: accounts[0],
        to: accounts[0],
        value: "0x0",
        data: "0x"
      }],
    }) as string;
    const result: TransactionResult = {
      from: accounts[0],
      to: accounts[0],
      txHash: txHash || ""
    };
    showResult("Transaction Sent", result);
  } catch (error) {
    console.error("Send transaction error:", error);
    const errorMessage = error instanceof Error ? error.message : "Failed to send transaction";
    showResult("Error", errorMessage);
  }
  setLoading("btn-send-transaction", false);
}

async function logout(): Promise<void> {
  try {
    if (web3auth && web3auth.connected) {
      await web3auth.logout();
    }
    currentPhoneNumber = "";
    currentEmail = "";
    
    document.querySelectorAll<HTMLInputElement>(".otp-input").forEach((input) => {
      input.value = "";
      input.classList.remove("filled");
    });
    
    const phoneInput = document.getElementById("phone-input") as HTMLInputElement | null;
    const emailInput = document.getElementById("email-input") as HTMLInputElement | null;
    
    if (phoneInput) phoneInput.value = "";
    if (emailInput) emailInput.value = "";
    
    showStep("step-phone");
  } catch (error) {
    console.error("Logout error:", error);
    showError("Failed to logout. Please refresh the page.");
  }
}

function showCompanyForm(): void {
  showStep("step-company-form");
}

function showApplicationResult(title: string, content: unknown, isError = false): void {
  const panel = document.getElementById("application-result");
  const titleEl = document.getElementById("application-result-title");
  const contentEl = document.getElementById("application-result-content");
  
  if (panel && titleEl && contentEl) {
    titleEl.textContent = title;
    contentEl.textContent = typeof content === "object" ? JSON.stringify(content, null, 2) : String(content);
    contentEl.style.color = isError ? "#ef4444" : "#10b981";
    panel.classList.add("show");
  }
}

function hideApplicationResult(): void {
  const panel = document.getElementById("application-result");
  if (panel) {
    panel.classList.remove("show");
  }
}

function getInputValue(id: string): string {
  const el = document.getElementById(id) as HTMLInputElement | HTMLSelectElement | null;
  return el ? el.value : "";
}

async function submitCompanyApplication(): Promise<void> {
  setLoading("btn-submit-application", true);
  
  let walletAddress = "";
  try {
    if (provider) {
      const accounts = await provider.request({ method: "eth_accounts" }) as string[];
      if (accounts && accounts.length > 0) {
        walletAddress = accounts[0];
      }
    }
  } catch (error) {
    console.error("Failed to get wallet address:", error);
  }
  
  if (!walletAddress) {
    showApplicationResult("Error", "Wallet address not available. Please ensure you are logged in.", true);
    setLoading("btn-submit-application", false);
    return;
  }
  
  const applicationData: CompanyApplicationData = {
    initialUser: {
      firstName: getInputValue("user-firstName"),
      lastName: getInputValue("user-lastName"),
      birthDate: getInputValue("user-birthDate"),
      nationalId: getInputValue("user-nationalId"),
      countryOfIssue: getInputValue("user-countryOfIssue"),
      email: getInputValue("user-email"),
      address: {
        line1: getInputValue("user-address-line1"),
        city: getInputValue("user-address-city"),
        region: getInputValue("user-address-region"),
        postalCode: getInputValue("user-address-postalCode"),
        countryCode: getInputValue("user-address-countryCode")
      },
      ipAddress: "203.0.113.1",
      isTermsOfServiceAccepted: true,
      walletAddress: walletAddress
    },
    name: getInputValue("company-name"),
    address: {
      line1: getInputValue("company-address-line1"),
      city: getInputValue("company-address-city"),
      region: getInputValue("company-address-region"),
      postalCode: getInputValue("company-address-postalCode"),
      countryCode: getInputValue("company-address-countryCode")
    },
    entity: {
      name: getInputValue("entity-name"),
      description: getInputValue("entity-description"),
      industry: getInputValue("entity-industry"),
      registrationNumber: getInputValue("entity-registrationNumber"),
      taxId: getInputValue("entity-taxId"),
      website: getInputValue("entity-website")
    },
    representatives: [
      {
        firstName: getInputValue("user-firstName"),
        lastName: getInputValue("user-lastName"),
        birthDate: getInputValue("user-birthDate"),
        nationalId: getInputValue("user-nationalId"),
        countryOfIssue: getInputValue("user-countryOfIssue"),
        email: getInputValue("user-email"),
        address: {
          line1: getInputValue("user-address-line1"),
          city: getInputValue("user-address-city"),
          region: getInputValue("user-address-region"),
          postalCode: getInputValue("user-address-postalCode"),
          countryCode: getInputValue("user-address-countryCode")
        }
      }
    ],
    ultimateBeneficialOwners: [
      {
        firstName: getInputValue("user-firstName"),
        lastName: getInputValue("user-lastName"),
        birthDate: getInputValue("user-birthDate"),
        nationalId: getInputValue("user-nationalId"),
        countryOfIssue: getInputValue("user-countryOfIssue"),
        email: getInputValue("user-email"),
        address: {
          line1: getInputValue("user-address-line1"),
          city: getInputValue("user-address-city"),
          region: getInputValue("user-address-region"),
          postalCode: getInputValue("user-address-postalCode"),
          countryCode: getInputValue("user-address-countryCode")
        }
      }
    ],
    sourceKey: "Web3Auth"
  };

  console.log("=== REQUEST BODY ===");
  console.log(JSON.stringify(applicationData, null, 2));
  console.log("===================");
  
  showApplicationResult("Request Body (Sending...)", applicationData);

  try {
    const proxyUrl = import.meta.env.VITE_PROXY_URL || "https://sr5v2cl6ol.execute-api.ap-northeast-1.amazonaws.com/prod";
    console.log("Sending to:", `${proxyUrl}/api/company-application`);
    
    const response = await fetch(`${proxyUrl}/api/company-application`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(applicationData)
    });

    const result = await response.json() as ApiResponse<unknown>;
    console.log("=== RESPONSE ===");
    console.log(JSON.stringify(result, null, 2));
    console.log("================");
    
    if (response.ok && result.status_code >= 200 && result.status_code < 300) {
      showApplicationResult("Success", result.data);
    } else {
      showApplicationResult("Error", result.data || result, true);
    }
  } catch (error) {
    console.error("Company application error:", error);
    const errorMessage = error instanceof Error ? error.message : "Failed to submit application";
    showApplicationResult("Error", errorMessage, true);
  }
  
  setLoading("btn-submit-application", false);
}

function setupEventListeners(): void {
  const btnSendSms = document.getElementById("btn-send-sms");
  const btnEmailLogin = document.getElementById("btn-email-login");
  const btnBackPhone = document.getElementById("btn-back-phone");
  const btnSendEmail = document.getElementById("btn-send-email");
  const btnLogout = document.getElementById("btn-logout");
  const btnGetUserInfo = document.getElementById("btn-get-user-info");
  const btnGetAccounts = document.getElementById("btn-get-accounts");
  const btnGetBalance = document.getElementById("btn-get-balance");
  const btnSignMessage = document.getElementById("btn-sign-message");
  const btnSendTransaction = document.getElementById("btn-send-transaction");
  const btnCloseResult = document.getElementById("btn-close-result");
  const btnCompanyApplication = document.getElementById("btn-company-application");
  const btnBackDashboard = document.getElementById("btn-back-dashboard");
  const btnSubmitApplication = document.getElementById("btn-submit-application");
  const btnCloseApplicationResult = document.getElementById("btn-close-application-result");
  const phoneInput = document.getElementById("phone-input");
  const emailInput = document.getElementById("email-input");

  if (btnSendSms) btnSendSms.addEventListener("click", sendSmsCode);
  if (btnEmailLogin) btnEmailLogin.addEventListener("click", () => showStep("step-email"));
  if (btnBackPhone) btnBackPhone.addEventListener("click", () => showStep("step-phone"));
  if (btnSendEmail) btnSendEmail.addEventListener("click", sendEmailCode);
  if (btnLogout) btnLogout.addEventListener("click", logout);
  
  if (btnGetUserInfo) btnGetUserInfo.addEventListener("click", getUserInfo);
  if (btnGetAccounts) btnGetAccounts.addEventListener("click", getAccounts);
  if (btnGetBalance) btnGetBalance.addEventListener("click", getBalance);
  if (btnSignMessage) btnSignMessage.addEventListener("click", signMessage);
  if (btnSendTransaction) btnSendTransaction.addEventListener("click", sendTransaction);
  if (btnCloseResult) btnCloseResult.addEventListener("click", hideResult);
  
  if (btnCompanyApplication) btnCompanyApplication.addEventListener("click", showCompanyForm);
  if (btnBackDashboard) btnBackDashboard.addEventListener("click", () => showStep("step-complete"));
  if (btnSubmitApplication) btnSubmitApplication.addEventListener("click", submitCompanyApplication);
  if (btnCloseApplicationResult) btnCloseApplicationResult.addEventListener("click", hideApplicationResult);
  
  if (phoneInput) {
    phoneInput.addEventListener("keypress", (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        sendSmsCode();
      }
    });
  }
  
  if (emailInput) {
    emailInput.addEventListener("keypress", (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        sendEmailCode();
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  setupEventListeners();
  populateNaicsCodes();
  initWeb3Auth();
});
