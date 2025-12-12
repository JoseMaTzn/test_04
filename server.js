const HTTP_PORT = process.env.PORT || 8080;

const express = require("express");
const app = express();
app.use(express.static("public"));  // css files
app.set("view engine", "ejs");      // ejs
app.use(express.urlencoded({ extended: true })); // forms

require("dotenv").config()

const session = require("express-session")
app.use(session({
    secret: "the quick brown fox jumped over the lazy dog",
    resave: false,
    saveUninitialized: false
}));

// ===== DATABASE =====
const mongoose = require('mongoose')

const managerSchema = new mongoose.Schema({
    name: String
})
const Manager = mongoose.model("managers", managerSchema)

const timeslotSchema = new mongoose.Schema({
    time: String,
    customer: String       
})
const Timeslot = mongoose.model("timeslots", timeslotSchema)


// ===== ROUTES =====

// 1. Login/Logout endpoints
app.get("/login", (req,res)=>{
    return res.render("login.ejs")
})
app.post("/login", async (req,res)=>{ 
    
    const manager_name = req.body.name

const user = await Manager.findOne({ manager_name })

if (!user) {
    const userAdded = await Manager.create({manager_name})
    req.session.user = userAdded
    return res.redirect("/manage")
    }

    req.session.user = user   
    return res.redirect("/manage")    
})
app.get("/logout", (req,res) => { 
    req.session.destroy(() => {
    return res.redirect("/") 
})        
})

// 2. Home Page endpoints
app.get("/", async (req, res) => {    
    // get all the timeslots from the database and display in UI.
    const slots = await Timeslot.find()    
    return res.render("home.ejs", {timeslots:slots})
})
app.post("/book/:id", async (req,res)=>{  
    if (!req.session.user) return res.redirect("/")
    
    //const reserv_num = await Timeslot.findById(req.params.id)

    const reserv_num = req.params.id
    const customer_name = req.body.txtCustomer
    const timeSelected = req.body.time
    
        await Timeslot.findByIdAndUpdate(
            reserv_num,
             {
                time: timeSelected,
                customer: customer_name
            }
        ) 

    return res.send(`Success, your reservation number is ${reserv_num}. <a href="/">Home</a>`)
})
app.get("/remind/:id", async (req,res)=>{     
    console.log("sdfdsf") 
    if (!req.session.user) return res.redirect("/")
        
        const reserv_num = req.params.id
        const timeSelected = req.body.time
    
        await Timeslot.findByIdAndUpdate(
            reserv_num,
             {
                time: timeSelected
            }
        ) 
    return res.send(`Reminder feature activated! <a href="/">Home</a>`)
})

// 3. Manage Bookings endpoints
app.get("/manage", async (req,res)=>{

    if (!req.session.user) return res.redirect("/")

    const slots = await Timeslot.find()

    return res.render("manageBookings.ejs", {timeslots:slots})
})
app.get("/cancel/:id", async (req,res)=>{  
    
    if (!req.session.user) return res.redirect("/")

    const reserv_num = req.params.id

    await Timeslot.findByIdAndUpdate(
        reserv_num,
        {
            time: "",
            customer: "" 
        }
    )
    return res.send(`Reservation cancelled. <a href="/manage">Manage Bookings?</a>`)
})


// ===== DATABASE POPULATION =====
const populateDatabase = async () => {       
    // Create managers
    const managerCount = await Manager.countDocuments({});
    if (managerCount === 0) {
        await Manager.create({name:"admin"})            
        console.log("DEBUG: Managers created.");
    } else {
        console.log("DEBUG: Managers collection already contains documents, so skipping insert of rows.");
    }

    // Create timeslots
    const timeslotCount = await Timeslot.countDocuments({});
    if (timeslotCount === 0) {
        await Timeslot.insertMany([
            { time: "18:00", customer: "" },
            { time: "18:30", customer: "alice" },
            { time: "19:00", customer: "bob" },
            { time: "19:30", customer: "" },            
        ]);
        console.log("DEBUG: Timeslots created.");
    } else {
        console.log("DEBUG: Timeslots collection already contains documents, so skipping insert of rows.");
    }
}

// ===== START SERVER =====

const startServer = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        populateDatabase();

        console.log("SUCCESS connecting to MONGO database");
        console.log("STARTING Express web server");

        app.listen(HTTP_PORT, () => {
            console.log(`server listening on: http://localhost:${HTTP_PORT}`);
        });
    } catch (err) {
        console.log("ERROR: connecting to MONGO database");
        console.log(err);
        console.log("Please resolve these errors and try again.");
    }
}

startServer()
