import Web3 from 'web3';
import EHRRegistry from '../../smart-contracts/artifacts/contracts/EHRRegistry.sol/EHRRegistry.json';

let web3;
let contract;

const initWeb3 = async () => {
    if (window.ethereum) {
        web3 = new Web3(window.ethereum);
        await window.ethereum.request({ method: 'eth_requestAccounts' });
    } else {
        console.error('Please install MetaMask!');
    }
};

const initContract = () => {
    const networkId = await web3.eth.net.getId();
    const deployedNetwork = EHRRegistry.networks[networkId];
    contract = new web3.eth.Contract(
        EHRRegistry.abi,
        deployedNetwork && deployedNetwork.address,
    );
};

const addRecord = async (recordData) => {
    const accounts = await web3.eth.getAccounts();
    return await contract.methods.addRecord(recordData).send({ from: accounts[0] });
};

const getRecord = async (recordId) => {
    return await contract.methods.getRecord(recordId).call();
};

export { initWeb3, initContract, addRecord, getRecord };