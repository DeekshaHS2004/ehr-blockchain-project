const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("EHRRegistry", function () {
    let EHRRegistry;
    let ehrRegistry;
    let owner;
    let addr1;
    let addr2;

    beforeEach(async function () {
        EHRRegistry = await ethers.getContractFactory("EHRRegistry");
        [owner, addr1, addr2] = await ethers.getSigners();
        ehrRegistry = await EHRRegistry.deploy();
        await ehrRegistry.deployed();
    });

    describe("Deployment", function () {
        it("Should set the right owner", async function () {
            expect(await ehrRegistry.owner()).to.equal(owner.address);
        });
    });

    describe("EHR Management", function () {
        it("Should allow adding a new EHR", async function () {
            const recordData = "Patient record data";
            await ehrRegistry.addEHR(addr1.address, recordData);
            const record = await ehrRegistry.getEHR(addr1.address);
            expect(record).to.equal(recordData);
        });

        it("Should allow updating an existing EHR", async function () {
            const recordData = "Initial record data";
            await ehrRegistry.addEHR(addr1.address, recordData);
            const updatedData = "Updated record data";
            await ehrRegistry.updateEHR(addr1.address, updatedData);
            const record = await ehrRegistry.getEHR(addr1.address);
            expect(record).to.equal(updatedData);
        });

        it("Should revert when trying to get a non-existent EHR", async function () {
            await expect(ehrRegistry.getEHR(addr2.address)).to.be.revertedWith("EHR does not exist");
        });
    });
});