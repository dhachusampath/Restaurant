import {Request,Response} from 'express';

import { getMenuByCategory } from '../services/menuService';


export async function getMenuHandler(req:Request,res:Response){
  try{

    const category = Array.isArray(req.params.category)?
    req.params.category[0] : (req.params.category || '');


    const items  =await getMenuByCategory(category);

    res.status(200).json({
      success:true,
      category,
      storage:'Redis Cache-Aside Pattern',
      count: items.length,
      data:items
    })
  }
  catch(error){
  res.status(500).json({success:false,error: (error as Error).message});
  }
}
