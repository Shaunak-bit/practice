const express = require("express");
const { PrismaClient } = require("@prisma/client");
const {z} = require("zod");

const customerSchema = z.object({
    name: z.string().min(1, "Name is required"),
    email: z.string().email()
})


const prisma = new PrismaClient();
const router = express.Router();

router.post("/",async(req, res) => {
    try{
        const {name,email} = req.body;
        const validatedData = customerSchema.safeParse({name,email});
        if(!validatedData.success){
            return res.status(400).json({message: validatedData.error.errors.map(err => err.message).join(", ")});
        }
        
        const existCustomer = await prisma.customer.findFirst({
            where:{
                name:validatedData.data.name,
                email:validatedData.data.email
            }
        })

        if(existCustomer){
            return res.status(400).json({message: "Customer already exists"});
        }
        const createCustomer = await prisma.customer.create({
            data:{
                name:validatedData.data.name,
                email:validatedData.data.email
            }
        })
        return res.status(201).json(createCustomer);
    }catch(err){
        return res.status(500).json({message: "Internal server error"});
    }
})

router.get("/",async(req,res)=>{
    try{
        const {page:pageParam,limit:limitParam,search} = req.query;
        const pageNum = Number(pageParam) || 1;
        const limitNum = Number(limitParam) || 10;
        const skip = (pageNum - 1) * limitNum;

        let where = {};

        if(search){
            where = {name:{contains:search, mode: "insensitive"}};
        }

        const find = await prisma.customer.findMany({
            where:where,
            skip:skip,
            take:limitNum
        })
        return res.status(200).json(find);
    }catch(err){
        return res.status(500).json({message: "Internal server error"});
    }
})

router.get("/:id",async(req, res) => {
    try{
        const {id} = req.params;

        const fetch = await prisma.customer.findUnique({
            where:{
                id:Number(id)
            }
        })
        if(!fetch){
            return res.status(404).json({message: "Customer not found"});
        }
        return res.status(200).json(fetch);

    }catch(err){
        return res.status(500).json({message: "Internal server error"});
    }

})

router.put("/:id",async(req, res) => {
    try{
        const {id} = req.params;
        const {name,email} = req.body;

        const validatedData = customerSchema.safeParse({name,email});
        if(!validatedData.success){
            return res.status(400).json({message: validatedData.error.errors.map(err => err.message).join(", ")});
        }


        const findCustomer = await prisma.customer.findUnique({
            where:{
                id:Number(id)
            }
        })
        if(!findCustomer){
            return res.status(404).json({message: "Customer not found"});
        }

        const updateCustomer = await prisma.customer.update({
            where:{
                id:Number(id)
            },
            data:{
                name:validatedData.data.name,
                email:validatedData.data.email
            }
        })
        return res.status(200).json(updateCustomer);
    }catch(err){
        return res.status(500).json({message: "Internal server error"});
    }

})

router.delete("/:id",async(req, res) => {
    try{
        const {id} = req.params;
        if(!id){
            return res.status(400).json({message: "Id is required"});
        }
        
        const findCustomer = await prisma.customer.findUnique({
            where:{
                id:Number(id)
            }
        })

        if(!findCustomer){
            return res.status(404).json({message: "Customer not found"});
        }
        const deleteCustomer = await prisma.customer.delete({
            where:{
                id:Number(id)
            }
        })
        return res.status(200).json({message: "Customer deleted successfully"});

    }catch(err){
        return res.status(500).json({message: "Internal server error"});
    }
})


module.exports = router;
