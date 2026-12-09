const pool = require('../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const comentariosControllers = {
    add: async (req, res) => {
        try {
            const { id_usuario, titulo,descripcion } = req.body;

            if (!titulo || !descripcion) {
                console.log('campos vacios')
                return res.status(200).json({ 
                    success:false,
                    message: 'todos los campos deben estar llenos' 
                });
            }

            const result = await pool.query(
                'INSERT INTO public.comentarios(id_usuario,titulo,descripcion) VALUES ($1, $2,$3) RETURNING id_comentario,id_usuario,titulo,descripcion',[id_usuario,titulo,descripcion]
            );

            return res.status(200).json({
                success:true,
                message:'Esta pinchando',
            })
            
        } catch (error) {
            console.error('Error en login:', error);
            res.status(500).json({ 
                error: 'Error en el servidor' 
            });
        }
    },
    getAll: async (req, res) => {
        try {
            const { id } = req.body;

            if (id==0) {
                return res.status(200).json({ 
                    success:false,
                    message: 'usuario no logueado' 
                });
            }

            const result = await pool.query(
                'SELECT * FROM public.comentarios WHERE id_usuario= $1',[id]
            );

            if(result.rows.length!=0){
                return res.status(200).json({
                    success:true,
                    lista:result.rows
                })
            }
            
            return res.status(200).json({
                    success:false,
                    lista:'No hay comentarios'
                })

            
            
        } catch (error) {
            console.error('Error en login:', error);
            res.status(500).json({ 
                error: 'Error en el servidor' 
            });
        }
    },
    borrar: async (req, res) => {
        try {
            const { id } = req.body;

            if (id==0) {
                return res.status(200).json({ 
                    success:false,
                    message: 'usuario no logueado' 
                });
            }

            const result = await pool.query(
                'DELETE FROM public.comentarios WHERE id_comentario= $1',[id]
            );

            const resultado_seguridad=await pool.query(
                'SELECT * FROM public.comentarios WHERE id_comentario= $1',[id]
            );

            if(result.rows.length==0){
                return res.status(200).json({
                    success:true,
                    message:'Comentario borrado'
                })
            }
            
            return res.status(200).json({
                    success:false,
                    lista:'Error al borrar Comentario'
                })

            
            
        } catch (error) {
            console.error('Error en login:', error);
            res.status(500).json({ 
                error: 'Error en el servidor' 
            });
        }
    },
    
};

module.exports = comentariosControllers;

